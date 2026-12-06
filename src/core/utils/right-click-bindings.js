(function (global) {
    'use strict';

    const menus = global.AnkaRightClick;
    if (!menus) throw new Error('Sağ tık menü yardımcısı yüklenemedi.');

    function bindToggle(name, id, panel, trigger, isOpen, close) {
        menus.register(id, {
            panel,
            trigger,
            group: 'app-menus',
            isOpen,
            close,
            dismissOnOutside: true,
            dismissOnEscape: true
        });
        const original = global[name];
        if (typeof original !== 'function') return;
        global[name] = function () {
            const result = original.apply(this, arguments);
            if (isOpen()) menus.activate(id);
            else menus.deactivate(id);
            return result;
        };
    }

    const quickMenu = document.getElementById('quick-actions-menu');
    const quickButton = document.getElementById('quick-actions-btn');
    bindToggle('closeQuickActions', 'quick-actions', quickMenu, quickButton,
        () => !!quickMenu && !quickMenu.hidden,
        () => global.closeQuickActions());
    const originalOpenQuickActions = global.openQuickActions;
    if (typeof originalOpenQuickActions === 'function') {
        global.openQuickActions = function () {
            const result = originalOpenQuickActions.apply(this, arguments);
            if (quickMenu && !quickMenu.hidden) menus.activate('quick-actions');
            else menus.deactivate('quick-actions');
            return result;
        };
    }

    const contextMenu = document.getElementById('ctx-menu');
    bindToggle('hideContextMenu', 'renderer-context-menu', contextMenu, null,
        () => !!contextMenu && !contextMenu.hidden,
        () => global.hideContextMenu());

    const tabMenu = document.getElementById('tab-dropdown-menu');
    const tabButton = document.getElementById('tab-dropdown-btn');
    bindToggle('closeTabDropdown', 'tab-dropdown', tabMenu, tabButton,
        () => !!tabMenu && tabMenu.classList.contains('open'),
        () => global.closeTabDropdown());

    global.AnkaRightClickBindings = true;
})(window);
