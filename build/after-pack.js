const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { execFile } = require('child_process');

function run(file, args, cwd) {
    return new Promise((resolve) => {
        execFile(file, args, { cwd, windowsHide: true }, (error, stdout, stderr) => {
            resolve({ error, stdout, stderr });
        });
    });
}

async function removeIfExists(p) {
    try {
        await fsp.rm(p, { recursive: true, force: true });
    } catch (_) {}
}

async function walkFiles(dir, filter) {
    const result = [];
    let items;
    try {
        items = await fsp.readdir(dir, { withFileTypes: true });
    } catch (_) {
        return result;
    }
    for (const item of items) {
        const full = path.join(dir, item.name);
        if (item.isDirectory()) {
            const nested = await walkFiles(full, filter);
            for (const n of nested) result.push(n);
        } else if (item.isFile() && filter(full, item.name)) {
            result.push(full);
        }
    }
    return result;
}

async function isElf(file) {
    try {
        const handle = await fsp.open(file, 'r');
        const buf = Buffer.alloc(4);
        const { bytesRead } = await handle.read(buf, 0, 4, 0);
        await handle.close();
        return bytesRead === 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46;
    } catch (_) {
        return false;
    }
}

async function isPe(file) {
    try {
        const handle = await fsp.open(file, 'r');
        const buf = Buffer.alloc(2);
        const { bytesRead } = await handle.read(buf, 0, 2, 0);
        await handle.close();
        return bytesRead === 2 && buf[0] === 0x4d && buf[1] === 0x5a;
    } catch (_) {
        return false;
    }
}

async function stripElf(file) {
    const { error } = await run('strip', ['--strip-all', file], path.dirname(file));
    return !error;
}

module.exports = async function afterPack(context) {
    const { appOutDir, electronPlatformName, packager } = context;
    const isWin = electronPlatformName === 'win32';
    const isLinux = electronPlatformName === 'linux';
    const isMac = electronPlatformName === 'darwin';
    const rootDir = packager.projectDir;
    const skipSwiftShader = process.env.SKIP_SWIFTSHADER !== '0';
    const removeInspector = process.env.REMOVE_INSPECTOR !== '0';
    const keepPak = process.env.KEEP_PAK === '1';

    await removeIfExists(path.join(appOutDir, 'LICENSE'));
    await removeIfExists(path.join(appOutDir, 'LICENSES.chromium.html'));
    await removeIfExists(path.join(appOutDir, 'LICENSE.electron.txt'));
    await removeIfExists(path.join(appOutDir, 'version'));
    await removeIfExists(path.join(appOutDir, 'resources', 'default_app.asar'));

    if (isWin) {
        if (skipSwiftShader) {
            await removeIfExists(path.join(appOutDir, 'vk_swiftshader.dll'));
            await removeIfExists(path.join(appOutDir, 'vk_swiftshader_icd.json'));
            await removeIfExists(path.join(appOutDir, 'libEGL.dll'));
            await removeIfExists(path.join(appOutDir, 'libGLESv2.dll'));
        }
        if (process.env.REMOVE_D3DCOMPILER === '1') {
            await removeIfExists(path.join(appOutDir, 'd3dcompiler_47.dll'));
        }
        if (!keepPak) {
            await removeIfExists(path.join(appOutDir, 'chrome_100_percent.pak'));
            await removeIfExists(path.join(appOutDir, 'chrome_200_percent.pak'));
        }
        await removeIfExists(path.join(appOutDir, 'resources', 'inspector'));
    }

    if (isLinux) {
        if (skipSwiftShader) {
            await removeIfExists(path.join(appOutDir, 'libvk_swiftshader.so'));
            await removeIfExists(path.join(appOutDir, 'vk_swiftshader_icd.json'));
        }
        if (removeInspector) {
            await removeIfExists(path.join(appOutDir, 'resources', 'inspector'));
        }
    }

    if (isMac) {
        if (skipSwiftShader) {
            await removeIfExists(path.join(appOutDir, 'Contents', 'Frameworks', 'Electron Framework.framework', 'Versions', 'A', 'Libraries', 'libvk_swiftshader.dylib'));
        }
    }

    if (isLinux) {
        const binaries = await walkFiles(appOutDir, (_, name) => {
            return !name.includes('.') || name.endsWith('.so') || name === 'chrome-sandbox' || name === 'chrome_crashpad_handler';
        });
        for (const file of binaries) {
            if (!(await isElf(file))) continue;
            const st = await fsp.stat(file).catch(() => null);
            if (!st || st.size < 4096) continue;
            await stripElf(file);
        }
    }

    if (isWin) {
        const binaries = await walkFiles(appOutDir, (_, name) => name.endsWith('.exe') || name.endsWith('.dll'));
        for (const file of binaries) {
            if (!(await isPe(file))) continue;
            const st = await fsp.stat(file).catch(() => null);
            if (!st || st.size < 4096) continue;
            const toolPath = path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'strip-pe.cmd' : 'strip-pe');
            if (!fs.existsSync(toolPath)) continue;
            await run(toolPath, [file], rootDir);
        }
    }
};