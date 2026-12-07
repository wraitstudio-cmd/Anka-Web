#!/usr/bin/env bash
set -euo pipefail

VERSION_URL="https://raw.githubusercontent.com/wraitstudio-cmd/Anka-Web/refs/heads/main/latest.yml"
USER_AGENT="AnkaWeb-Kurulum/2.0"

YML=$(curl -fsSL -A "$USER_AGENT" --max-time 20 "$VERSION_URL")

get_field() {
    local field="$1"
    printf '%s\n' "$YML" | awk -v f="$field" '
        $0 ~ "^[[:space:]]*" f "[[:space:]]*:" {
            sub("^[[:space:]]*" f "[[:space:]]*:[[:space:]]*", "")
            gsub(/^[[:space:]]+|[[:space:]]+$/, "")
            print
            exit
        }
    '
}

strip_quotes() {
    local s="$1"
    s="${s#[\"\']}"
    s="${s%[\"\']}"
    printf '%s' "$s"
}

VERSION=$(get_field "version")
VERSION=$(strip_quotes "$VERSION")

PKG_URL=""
PKG_TYPE=""

for candidate in deb rpm appimage targz; do
    url=$(get_field "url_$candidate")
    url=$(strip_quotes "$url")
    if [ -z "$url" ]; then
        continue
    fi
    case "$candidate" in
        deb)
            if command -v dpkg >/dev/null 2>&1; then
                PKG_URL="$url"; PKG_TYPE=deb; break
            fi
            ;;
        rpm)
            if command -v rpm >/dev/null 2>&1; then
                PKG_URL="$url"; PKG_TYPE=rpm; break
            fi
            ;;
        appimage)
            PKG_URL="$url"; PKG_TYPE=appimage; break
            ;;
        targz)
            PKG_URL="$url"; PKG_TYPE=targz; break
            ;;
    esac
done

if [ -z "$PKG_URL" ]; then
    echo "Hata: Bu sistem icin uygun paket bulunamadi." >&2
    exit 1
fi

FILENAME=$(basename "${PKG_URL%%\?*}")
FILENAME=$(printf '%s' "$FILENAME" | tr -d '\r\n')
if [ -z "$FILENAME" ]; then
    FILENAME="anka-web.$$"
fi
TMPFILE="/tmp/${FILENAME}.$$"

trap 'rm -f "$TMPFILE"' EXIT

SUDO=""
if [ "$EUID" -ne 0 ]; then
    if command -v sudo >/dev/null 2>&1; then
        SUDO="sudo"
    fi
fi

echo "========================================="
echo "       Anka Web Kurulum Sihirbazi        "
echo "========================================="
echo ""
echo "[+] Surum: ${VERSION:-bilinmiyor}"
echo "[+] Paket turu: $PKG_TYPE"
echo ""
echo "Indiriliyor: $FILENAME"
curl -fL --progress-bar -A "$USER_AGENT" -o "$TMPFILE" "$PKG_URL"
echo ""
echo "[+] Indirme tamamlandi."
echo ""
echo "Gerekli kutuphaneler kontrol ediliyor..."

if command -v apt-get >/dev/null 2>&1; then
    $SUDO apt-get update -y >/dev/null 2>&1 || true
    $SUDO apt-get install -y libgtk-3-0 libnotify4 libnss3 libxss1 libxtst6 xdg-utils libatspi2.0-0 libsecret-1-0 libasound2 || true
elif command -v dnf >/dev/null 2>&1; then
    $SUDO dnf install -y gtk3 libnotify nss libXScrnSaver libXtst xdg-utils atspi libsecret alsa-lib || true
elif command -v yum >/dev/null 2>&1; then
    $SUDO yum install -y gtk3 libnotify nss libXScrnSaver libXtst xdg-utils atspi libsecret alsa-lib || true
elif command -v zypper >/dev/null 2>&1; then
    $SUDO zypper --non-interactive install gtk3 libnotify4 mozilla-nss libXScrnSaver1 libXtst6 xdg-utils at-spi2-core libsecret-1-0 libasound2 || true
fi

echo ""
echo "Kuruluyor..."

case "$PKG_TYPE" in
    deb)
        $SUDO dpkg -i "$TMPFILE" || true
        if command -v apt-get >/dev/null 2>&1; then
            $SUDO apt-get install -f -y
        elif command -v apt >/dev/null 2>&1; then
            $SUDO apt install -f -y
        fi
        ;;
    rpm)
        if command -v dnf >/dev/null 2>&1; then
            $SUDO dnf install -y "$TMPFILE" || $SUDO rpm -i --replacepkgs "$TMPFILE"
        elif command -v zypper >/dev/null 2>&1; then
            $SUDO zypper --non-interactive install --allow-unsigned-rpm "$TMPFILE" || $SUDO rpm -i --replacepkgs "$TMPFILE"
        elif command -v yum >/dev/null 2>&1; then
            $SUDO yum install -y "$TMPFILE" || $SUDO rpm -i --replacepkgs "$TMPFILE"
        else
            $SUDO rpm -i --replacepkgs "$TMPFILE"
        fi
        ;;
    appimage)
        mkdir -p "$HOME/.local/bin"
        install -m 755 "$TMPFILE" "$HOME/.local/bin/anka-web"
        echo "[+] Kuruldu: $HOME/.local/bin/anka-web"
        echo "[i] $HOME/.local/bin klasorunun PATH'te oldugundan emin olun."
        ;;
    targz)
        DEST="$HOME/.local/share/anka-web"
        mkdir -p "$DEST"
        tar -xzf "$TMPFILE" -C "$DEST"
        echo "[+] Arsiv acildi: $DEST"
        ;;
esac

echo ""
echo "[+] Islem tamamlandi."