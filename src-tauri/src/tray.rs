use crate::config::AppSettings;
use crate::i18n::{platform_click_through_key, t};
use crate::{
    apply_breed_and_save, apply_keyboard_layout_and_save, apply_keyboard_orientation_and_save,
    apply_scale_and_save, apply_tail_key_mode_and_save, is_pet_visible, reset_window_position,
    set_pet_always_on_top, set_pet_visible, shutdown_pet_windows, AppState,
};
use std::sync::{Mutex, OnceLock};
use tauri::image::Image;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Listener, Manager, Wry};

#[derive(Clone)]
struct TrayCheckHandles {
    choices: Vec<(CheckMenuItem<Wry>, fn(&AppSettings) -> bool)>,
    render_menu: Submenu<Wry>,
    collar_menu: Submenu<Wry>,
    headset_menu: Submenu<Wry>,
    scale_menu: Submenu<Wry>,
    pause_guard: CheckMenuItem<Wry>,
    click_through: CheckMenuItem<Wry>,
    key_bubbles: CheckMenuItem<Wry>,
    privacy_guard: CheckMenuItem<Wry>,
    sound_toggle: CheckMenuItem<Wry>,
    always_on_top: CheckMenuItem<Wry>,
    autostart: CheckMenuItem<Wry>,
    mcp_toggle: CheckMenuItem<Wry>,
    fps_60: CheckMenuItem<Wry>,
    fps_30: CheckMenuItem<Wry>,
    lang_zh_cn: CheckMenuItem<Wry>,
    lang_en_us: CheckMenuItem<Wry>,
}

fn active_handles() -> &'static Mutex<Option<TrayCheckHandles>> {
    static HANDLES: OnceLock<Mutex<Option<TrayCheckHandles>>> = OnceLock::new();
    HANDLES.get_or_init(|| Mutex::new(None))
}

fn default_tray_tooltip(lang: &str) -> String {
    #[cfg(windows)]
    {
        if crate::win_is_elevated() {
            return t(lang, "tray.tooltip_admin");
        }
    }
    t(lang, "tray.tooltip")
}

pub fn sync_checkmarks(s: &AppSettings) {
    let handles = active_handles().lock().ok().and_then(|guard| guard.clone());
    if let Some(h) = handles {
        for (item, selected) in &h.choices {
            let _ = item.set_checked(selected(s));
        }
        let classic = s.cat_breed == "black";
        let _ = h.render_menu.set_enabled(classic);
        let _ = h.collar_menu.set_enabled(classic && s.render_mode == "3d");
        let _ = h.headset_menu.set_enabled(classic);
        let _ = h.scale_menu.set_text(scale_menu_label(s));
        let _ = h.click_through.set_checked(s.click_through_locked);
        let _ = h.key_bubbles.set_checked(s.show_key_bubbles);
        let _ = h.privacy_guard.set_checked(s.privacy_password_guard);
        let _ = h.sound_toggle.set_checked(s.sound_enabled);
        let _ = h.always_on_top.set_checked(s.always_on_top);
        let _ = h.autostart.set_checked(s.autostart);
        let _ = h.mcp_toggle.set_checked(s.mcp_enabled);
        let _ = h.fps_30.set_checked(s.fps_cap == 30);
        let _ = h.fps_60.set_checked(s.fps_cap != 30);
        let _ = h.lang_zh_cn.set_checked(s.language == "zh-CN");
        let _ = h.lang_en_us.set_checked(s.language == "en-US");
    }
}

fn scale_menu_label(settings: &AppSettings) -> String {
    format!("{} ({}%)", t(&settings.language, "tray.scale_menu"), (settings.scale * 100.0).round())
}

fn build_tray_menu(
    app: &AppHandle,
    initial: &AppSettings,
    paused: bool,
) -> tauri::Result<(Menu<Wry>, TrayCheckHandles)> {
    let lang = initial.language.as_str();

    #[cfg(windows)]
    let display_menu = crate::windows_display::create_menu(app)?;
    #[cfg(target_os = "macos")]
    let display_menu = crate::macos_window::create_display_menu(app)?;

    let toggle_show = MenuItem::with_id(app, "toggle_show", t(lang, "tray.toggle_show"), true, None::<&str>)?;
    let pause_guard = CheckMenuItem::with_id(
        app,
        "pause_guard",
        t(lang, "tray.pause_guard"),
        true,
        paused,
        None::<&str>,
    )?;
    #[cfg(windows)]
    let restart_as_admin = {
        let elevated = crate::win_is_elevated();
        let label = if elevated {
            t(lang, "tray.admin_ready")
        } else {
            t(lang, "tray.admin_restart")
        };
        MenuItem::with_id(app, "restart_as_admin", label, !elevated, None::<&str>)?
    };

    let click_through = CheckMenuItem::with_id(
        app,
        "click_through",
        t(lang, platform_click_through_key()),
        true,
        initial.click_through_locked,
        None::<&str>,
    )?;
    let key_bubbles = CheckMenuItem::with_id(
        app,
        "key_bubbles",
        t(lang, "tray.key_bubbles"),
        true,
        initial.show_key_bubbles,
        None::<&str>,
    )?;
    let privacy_guard = CheckMenuItem::with_id(
        app,
        "privacy_guard",
        t(lang, "tray.privacy_guard"),
        true,
        initial.privacy_password_guard,
        None::<&str>,
    )?;
    let sound_toggle = CheckMenuItem::with_id(
        app,
        "sound_toggle",
        t(lang, "tray.sound_toggle"),
        true,
        initial.sound_enabled,
        None::<&str>,
    )?;
    let always_on_top = CheckMenuItem::with_id(
        app,
        "always_on_top",
        t(lang, "tray.always_on_top"),
        true,
        initial.always_on_top,
        None::<&str>,
    )?;
    let autostart = CheckMenuItem::with_id(
        app,
        "autostart",
        t(lang, "tray.autostart"),
        true,
        initial.autostart,
        None::<&str>,
    )?;
    let mcp_toggle = CheckMenuItem::with_id(
        app,
        "mcp_toggle",
        t(lang, "tray.mcp_toggle"),
        true,
        initial.mcp_enabled,
        None::<&str>,
    )?;

    let mut choices = Vec::new();
    let mut choice = |id: &str, key: &str, selected: fn(&AppSettings) -> bool| -> tauri::Result<CheckMenuItem<Wry>> {
        let item = CheckMenuItem::with_id(app, id, t(lang, key), true, selected(initial), None::<&str>)?;
        choices.push((item.clone(), selected));
        Ok(item)
    };
    let breed_black = choice("breed_black", "breeds.black", |s| s.cat_breed == "black")?;
    let breed_dafeiyu = choice("breed_dafeiyu", "breeds.dafeiyu", |s| s.cat_breed == "dafeiyu")?;
    let breed_dafeiyu_refined = choice("breed_dafeiyu_refined", "breeds.dafeiyuRefined", |s| s.cat_breed == "dafeiyu-refined")?;
    let breed_white_dragon = choice("breed_white_dragon", "breeds.whiteDragon", |s| s.cat_breed == "white-dragon")?;
    let breed_ornate = choice("breed_white_dragon_ornate", "breeds.whiteDragonOrnate", |s| s.cat_breed == "white-dragon-ornate")?;
    let breed_menu = Submenu::with_items(
        app,
        t(lang, "tray.breed_menu"),
        true,
        &[&breed_black, &breed_dafeiyu, &breed_dafeiyu_refined, &breed_white_dragon, &breed_ornate],
    )?;

    let classic = initial.cat_breed == "black";
    let render_2d = choice("render_2d", "menu.render_2d", |s| s.render_mode == "2d")?;
    let render_3d = choice("render_3d", "menu.render_3d", |s| s.render_mode == "3d")?;
    let render_menu = Submenu::with_items(app, t(lang, "menu.render_mode_label"), classic, &[&render_2d, &render_3d])?;
    let collar_none = choice("collar_none", "menu.collar_none", |s| s.collar_color == "none")?;
    let collar_red = choice("collar_red", "menu.collar_red", |s| s.collar_color == "red")?;
    let collar_blue = choice("collar_blue", "menu.collar_blue", |s| s.collar_color == "blue")?;
    let collar_pink = choice("collar_pink", "menu.collar_pink", |s| s.collar_color == "pink")?;
    let collar_green = choice("collar_green", "menu.collar_green", |s| s.collar_color == "green")?;
    let collar_menu = Submenu::with_items(app, t(lang, "menu.collar_label"), classic && initial.render_mode == "3d", &[&collar_none, &collar_red, &collar_blue, &collar_pink, &collar_green])?;
    let headset_auto = choice("headset_auto", "menu.headphone_auto", |s| s.headphone_mode == "auto")?;
    let headset_on = choice("headset_on", "menu.headphone_on", |s| s.headphone_mode == "on")?;
    let headset_off = choice("headset_off", "menu.headphone_off", |s| s.headphone_mode == "off")?;
    let headset_menu = Submenu::with_items(app, t(lang, "menu.headphone_label"), classic, &[&headset_off, &headset_auto, &headset_on])?;

    let scale_down = MenuItem::with_id(app, "scale_down", t(lang, "tray.scale_down"), true, None::<&str>)?;
    let scale_up = MenuItem::with_id(app, "scale_up", t(lang, "tray.scale_up"), true, None::<&str>)?;
    let scale_sep = PredefinedMenuItem::separator(app)?;
    let scale_25 = choice("scale_25", "tray.scale_25", |s| (s.scale * 100.0).round() == 25.0)?;
    let scale_50 = choice("scale_50", "tray.scale_50", |s| (s.scale * 100.0).round() == 50.0)?;
    let scale_75 = choice("scale_75", "tray.scale_75", |s| (s.scale * 100.0).round() == 75.0)?;
    let scale_100 = choice("scale_100", "tray.scale_100", |s| (s.scale * 100.0).round() == 100.0)?;
    let scale_125 = choice("scale_125", "tray.scale_125", |s| (s.scale * 100.0).round() == 125.0)?;
    let scale_150 = choice("scale_150", "tray.scale_150", |s| (s.scale * 100.0).round() == 150.0)?;
    let scale_menu = Submenu::with_items(
        app,
        scale_menu_label(initial),
        true,
        &[&scale_down, &scale_up, &scale_sep, &scale_25, &scale_50, &scale_75, &scale_100, &scale_125, &scale_150],
    )?;

    let kb_65 = choice("kb_65", "tray.kb_65", |s| s.keyboard_layout == "65")?;
    let kb_108 = choice("kb_108", "tray.kb_108", |s| s.keyboard_layout == "108")?;
    let kb_sep = PredefinedMenuItem::separator(app)?;
    let kb_cat = choice("kb_cat", "tray.kb_cat", |s| s.keyboard_orientation == "cat")?;
    let kb_viewer = choice("kb_viewer", "tray.kb_viewer", |s| s.keyboard_orientation == "viewer")?;
    let kb_menu = Submenu::with_items(
        app,
        t(lang, "tray.kb_menu"),
        true,
        &[&kb_65, &kb_108, &kb_sep, &kb_cat, &kb_viewer],
    )?;

    let tail_smart = choice("tail_smart", "tray.tail_smart", |s| s.tail_key_mode == "smart")?;
    let tail_custom = choice("tail_custom", "tray.tail_custom", |s| s.tail_key_mode == "custom")?;
    let tail_edge = choice("tail_edge", "tray.tail_edge", |s| s.tail_key_mode == "edge")?;
    let tail_off = choice("tail_off", "tray.tail_off", |s| s.tail_key_mode == "off")?;
    let tail_sep = PredefinedMenuItem::separator(app)?;
    let tail_pick = MenuItem::with_id(app, "tail_pick_keys", t(lang, "tray.tail_pick"), true, None::<&str>)?;
    let tail_menu = Submenu::with_items(
        app,
        t(lang, "tray.tail_menu"),
        true,
        &[
            &tail_smart,
            &tail_custom,
            &tail_edge,
            &tail_off,
            &tail_sep,
            &tail_pick,
        ],
    )?;

    let fps_60 = CheckMenuItem::with_id(app, "fps_60", t(lang, "tray.fps_60"), true, initial.fps_cap != 30, None::<&str>)?;
    let fps_30 = CheckMenuItem::with_id(app, "fps_30", t(lang, "tray.fps_30"), true, initial.fps_cap == 30, None::<&str>)?;
    let fps_menu = Submenu::with_items(app, t(lang, "tray.fps_menu"), true, &[&fps_60, &fps_30])?;

    let lang_zh_cn = CheckMenuItem::with_id(app, "lang_zh-CN", "简体中文", true, initial.language == "zh-CN", None::<&str>)?;
    let lang_en_us = CheckMenuItem::with_id(app, "lang_en-US", "English", true, initial.language == "en-US", None::<&str>)?;
    let lang_menu = Submenu::with_items(
        app,
        t(lang, "tray.lang_menu"),
        true,
        &[&lang_zh_cn, &lang_en_us],
    )?;

    let copy_mcp = MenuItem::with_id(app, "copy_mcp", t(lang, "menu.copy_mcp"), true, None::<&str>)?;
    let copy_hooks = MenuItem::with_id(app, "copy_hooks", t(lang, "menu.copy_hooks"), true, None::<&str>)?;
    let mcp_menu = Submenu::with_items(app, t(lang, "tray.mcp_menu"), true, &[&mcp_toggle, &copy_mcp, &copy_hooks])?;

    let reset_pos = MenuItem::with_id(app, "reset_pos", t(lang, "tray.reset_pos"), true, None::<&str>)?;
    #[cfg(windows)]
    let desktop_shortcut =
        MenuItem::with_id(app, "desktop_shortcut", t(lang, "tray.desktop_shortcut"), true, None::<&str>)?;
    #[cfg(target_os = "macos")]
    let mac_input_menu = {
        let mac_reset_perms = MenuItem::with_id(
            app,
            "mac_reset_permissions",
            t(lang, "tray.mac_reset_perms"),
            true,
            None::<&str>,
        )?;
        let mac_reconnect = MenuItem::with_id(
            app,
            "mac_reconnect_input",
            t(lang, "tray.mac_reconnect"),
            true,
            None::<&str>,
        )?;
        let mac_diag = MenuItem::with_id(
            app,
            "mac_diagnose_input",
            t(lang, "tray.mac_diag"),
            true,
            None::<&str>,
        )?;
        let mac_sep = PredefinedMenuItem::separator(app)?;
        let mac_open_listen = MenuItem::with_id(
            app,
            "mac_open_input_monitoring",
            t(lang, "tray.mac_open_listen"),
            true,
            None::<&str>,
        )?;
        let mac_open_ax = MenuItem::with_id(
            app,
            "mac_open_accessibility",
            t(lang, "tray.mac_open_ax"),
            true,
            None::<&str>,
        )?;
        Submenu::with_items(
            app,
            t(lang, "tray.mac_input_menu"),
            true,
            &[
                &mac_reset_perms,
                &mac_reconnect,
                &mac_diag,
                &mac_sep,
                &mac_open_listen,
                &mac_open_ax,
            ],
        )?
    };
    let quit = MenuItem::with_id(app, "quit", t(lang, "tray.quit"), true, None::<&str>)?;

    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;

    let menu = Menu::with_items(
        app,
        &[
            &toggle_show,
            &pause_guard,
            #[cfg(windows)]
            &restart_as_admin,
            &sep1,
            &click_through,
            &privacy_guard,
            &key_bubbles,
            &sound_toggle,
            &always_on_top,
            &breed_menu,
            &render_menu,
            &collar_menu,
            &headset_menu,
            &kb_menu,
            &tail_menu,
            &scale_menu,
            &fps_menu,
            &lang_menu,
            #[cfg(target_os = "macos")]
            &mac_input_menu,
            #[cfg(windows)]
            &desktop_shortcut,
            #[cfg(any(windows, target_os = "macos"))]
            &display_menu,
            &reset_pos,
            &autostart,
            &mcp_menu,
            &sep2,
            &quit,
        ],
    )?;

    let handles = TrayCheckHandles {
        choices,
        render_menu,
        collar_menu,
        headset_menu,
        scale_menu,
        pause_guard,
        click_through,
        key_bubbles,
        privacy_guard,
        sound_toggle,
        always_on_top,
        autostart,
        mcp_toggle,
        fps_60,
        fps_30,
        lang_zh_cn,
        lang_en_us,
    };

    Ok((menu, handles))
}

pub fn refresh_tray_language(app: &AppHandle) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || {
        let state = handle.state::<AppState>();
        let settings = state.settings.lock().unwrap().clone();
        let paused = state.paused_guard.load(std::sync::atomic::Ordering::SeqCst);
        if let Ok((new_menu, new_handles)) = build_tray_menu(&handle, &settings, paused) {
            if let Ok(mut guard) = active_handles().lock() {
                *guard = Some(new_handles);
            }
            if let Some(tray) = handle.tray_by_id("kuro-tray") {
                let _ = tray.set_menu(Some(new_menu));
                let tip = if paused {
                    format!("KuroCat ({})", t(&settings.language, "tray.pause_guard"))
                } else {
                    default_tray_tooltip(&settings.language)
                };
                let _ = tray.set_tooltip(Some(tip));
            }
        }
    });
}

fn set_appearance(app: &AppHandle, update: impl FnOnce(&mut AppSettings)) {
    let state = app.state::<AppState>();
    let updated = {
        let mut s = state.settings.lock().unwrap();
        update(&mut s);
        crate::config::save_settings(&s);
        s.clone()
    };
    let _ = app.emit("kuro-settings", updated);
}

// A native tray action does not focus the pet WebView, so browser clipboard writes may be denied.
fn copy_to_clipboard(text: &str) -> std::io::Result<()> {
    use std::io::Write;
    use std::process::{Command, Stdio};

    #[cfg(windows)]
    let (mut command, data) = {
        use std::os::windows::process::CommandExt;
        let mut command = Command::new("clip.exe");
        command.creation_flags(0x08000000); // CREATE_NO_WINDOW
        let data = text.encode_utf16().flat_map(u16::to_le_bytes).collect::<Vec<_>>();
        (command, data)
    };
    #[cfg(target_os = "macos")]
    let (mut command, data) = (Command::new("pbcopy"), text.as_bytes());
    #[cfg(all(not(windows), not(target_os = "macos")))]
    let (mut command, data) = {
        let command = if std::env::var_os("WAYLAND_DISPLAY").is_some() {
            Command::new("wl-copy")
        } else {
            let mut cmd = Command::new("xclip");
            cmd.args(["-selection", "clipboard"]);
            cmd
        };
        (command, text.as_bytes())
    };

    let mut child = command.stdin(Stdio::piped()).stdout(Stdio::null()).stderr(Stdio::null()).spawn()?;
    let written = child.stdin.take().unwrap().write_all(&data);
    let status = child.wait()?;
    written?;
    if status.success() { Ok(()) } else { Err(std::io::Error::other("clipboard write failed")) }
}

fn apply_language_and_save(app: &AppHandle, raw_lang: &str) {
    let state = app.state::<AppState>();
    let updated = {
        let mut s = state.settings.lock().unwrap();
        s.language = crate::config::normalize_language(raw_lang);
        crate::config::save_settings(&s);
        s.clone()
    };
    refresh_tray_language(app);
    let _ = app.emit("kuro-settings", updated);
}

fn apply_fps_cap_and_save(app: &AppHandle, cap: u16) {
    let state = app.state::<AppState>();
    let updated = {
        let mut s = state.settings.lock().unwrap();
        s.fps_cap = crate::config::normalize_fps_cap(cap);
        crate::config::save_settings(&s);
        s.clone()
    };
    sync_checkmarks(&updated);
    let _ = app.emit("kuro-settings", updated);
}

pub fn setup_tray(app: &AppHandle, initial: &AppSettings) -> tauri::Result<()> {
    let (menu, handles) = build_tray_menu(app, initial, false)?;
    if let Ok(mut guard) = active_handles().lock() {
        *guard = Some(handles);
    }

    let icon = Image::from_bytes(include_bytes!("../icons/tray-icon.png"))?;

    // Keep the native menu in sync with settings changed via the pet or MCP.
    app.listen("kuro-settings", move |ev| {
        if let Ok(s) = serde_json::from_str::<AppSettings>(ev.payload()) {
            sync_checkmarks(&s);
        }
    });

    TrayIconBuilder::with_id("kuro-tray")
        .icon(icon)
        .tooltip(default_tray_tooltip(&initial.language))
        .menu(&menu)
        .show_menu_on_left_click(cfg!(target_os = "macos"))
        .on_tray_icon_event(move |tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                let state = app.state::<AppState>();
                if state.paused_guard.load(std::sync::atomic::Ordering::SeqCst) {
                    state
                        .paused_guard
                        .store(false, std::sync::atomic::Ordering::SeqCst);
                    crate::input_hook::set_hooks_paused(false);
                    if let Ok(guard) = active_handles().lock() {
                        if let Some(h) = guard.as_ref() {
                            let _ = h.pause_guard.set_checked(false);
                        }
                    }
                    let lang = state.settings.lock().unwrap().language.clone();
                    let _ = tray.set_tooltip(Some(default_tray_tooltip(&lang)));
                    set_pet_visible(app, true);
                } else {
                    let vis = is_pet_visible(app);
                    set_pet_visible(app, !vis);
                }
            }
        })
        .on_menu_event(move |app, event| {
            let state = app.state::<AppState>();
            match event.id().as_ref() {
                "toggle_show" => {
                    if state.paused_guard.load(std::sync::atomic::Ordering::SeqCst) {
                        state
                            .paused_guard
                            .store(false, std::sync::atomic::Ordering::SeqCst);
                        crate::input_hook::set_hooks_paused(false);
                        if let Ok(guard) = active_handles().lock() {
                            if let Some(h) = guard.as_ref() {
                                let _ = h.pause_guard.set_checked(false);
                            }
                        }
                        let lang = state.settings.lock().unwrap().language.clone();
                        if let Some(tray) = app.tray_by_id("kuro-tray") {
                            let _ = tray.set_tooltip(Some(default_tray_tooltip(&lang)));
                        }
                        set_pet_visible(app, true);
                    } else {
                        let next_vis = !is_pet_visible(app);
                        set_pet_visible(app, next_vis);
                    }
                }
                "pause_guard" => {
                    let next = !state
                        .paused_guard
                        .load(std::sync::atomic::Ordering::SeqCst);
                    state
                        .paused_guard
                        .store(next, std::sync::atomic::Ordering::SeqCst);
                    crate::input_hook::set_hooks_paused(next);
                    if let Ok(guard) = active_handles().lock() {
                        if let Some(h) = guard.as_ref() {
                            let _ = h.pause_guard.set_checked(next);
                        }
                    }
                    let lang = state.settings.lock().unwrap().language.clone();
                    if let Some(tray) = app.tray_by_id("kuro-tray") {
                        let tip = if next {
                            format!("KuroCat ({})", t(&lang, "tray.pause_guard"))
                        } else {
                            default_tray_tooltip(&lang)
                        };
                        let _ = tray.set_tooltip(Some(tip));
                    }
                    set_pet_visible(app, !next);
                }
                #[cfg(windows)]
                "restart_as_admin" => {
                    if !crate::win_is_elevated() {
                        crate::win_restart_as_admin(app.clone());
                    }
                }
                "click_through" => {
                    let updated = {
                        let mut s = state.settings.lock().unwrap();
                        s.click_through_locked = !s.click_through_locked;
                        crate::config::save_settings(&s);
                        s.clone()
                    };
                    sync_checkmarks(&updated);
                    let _ = app.emit("kuro-settings", updated);
                }
                "key_bubbles" => {
                    let updated = {
                        let mut s = state.settings.lock().unwrap();
                        s.show_key_bubbles = !s.show_key_bubbles;
                        crate::config::save_settings(&s);
                        s.clone()
                    };
                    sync_checkmarks(&updated);
                    let _ = app.emit("kuro-settings", updated);
                }
                "privacy_guard" => {
                    let updated = {
                        let mut s = state.settings.lock().unwrap();
                        s.privacy_password_guard = !s.privacy_password_guard;
                        crate::config::save_settings(&s);
                        s.clone()
                    };
                    sync_checkmarks(&updated);
                    let _ = app.emit("kuro-settings", updated);
                }
                "sound_toggle" => {
                    let updated = {
                        let mut s = state.settings.lock().unwrap();
                        s.sound_enabled = !s.sound_enabled;
                        crate::config::save_settings(&s);
                        s.clone()
                    };
                    sync_checkmarks(&updated);
                    let _ = app.emit("kuro-settings", updated);
                }
                "always_on_top" => {
                    let (on_top, updated) = {
                        let mut s = state.settings.lock().unwrap();
                        s.always_on_top = !s.always_on_top;
                        let on_top = s.always_on_top;
                        crate::config::save_settings(&s);
                        (on_top, s.clone())
                    };
                    sync_checkmarks(&updated);
                    set_pet_always_on_top(app, on_top);
                    let _ = app.emit("kuro-settings", updated);
                }
                "autostart" => {
                    let mut s = state.settings.lock().unwrap();
                    let next = !s.autostart;
                    if crate::config::set_windows_autostart(next).is_ok() {
                        s.autostart = next;
                        crate::config::save_settings(&s);
                        let updated = s.clone();
                        drop(s);
                        sync_checkmarks(&updated);
                        let _ = app.emit("kuro-settings", updated);
                    }
                }
                "mcp_toggle" => {
                    let updated = {
                        let mut s = state.settings.lock().unwrap();
                        s.mcp_enabled = !s.mcp_enabled;
                        let enabled = s.mcp_enabled;
                        state
                            .mcp_enabled
                            .store(enabled, std::sync::atomic::Ordering::Relaxed);
                        crate::config::save_settings(&s);
                        s.clone()
                    };
                    sync_checkmarks(&updated);
                    let _ = app.emit("kuro-settings", updated);
                }
                "copy_mcp" | "copy_hooks" => {
                    let text = if event.id().as_ref() == "copy_mcp" {
                        crate::get_mcp_config()
                    } else {
                        crate::get_agent_hooks_config(app.state::<AppState>())
                    };
                    let app = app.clone();
                    std::thread::spawn(move || {
                        let copied = copy_to_clipboard(&text).is_ok();
                        if let Some(tray) = app.tray_by_id("kuro-tray") {
                            let lang = app.state::<AppState>().settings.lock().unwrap().language.clone();
                            let key = if copied { "menu.copied_hint" } else { "tray.copy_failed" };
                            let _ = tray.set_tooltip(Some(format!("KuroCat · {}", t(&lang, key))));
                        }
                    });
                }
                id @ ("render_2d" | "render_3d") => {
                    set_appearance(app, |s| s.render_mode = id["render_".len()..].to_string());
                }
                id @ ("collar_none" | "collar_red" | "collar_blue" | "collar_pink" | "collar_green") => {
                    set_appearance(app, |s| s.collar_color = id["collar_".len()..].to_string());
                }
                id @ ("headset_off" | "headset_on" | "headset_auto") => {
                    set_appearance(app, |s| s.headphone_mode = id["headset_".len()..].to_string());
                }
                id @ ("scale_down" | "scale_up") => {
                    let percent = (state.settings.lock().unwrap().scale * 100.0).round();
                    let step = if id == "scale_up" { 1.0 } else { -1.0 };
                    apply_scale_and_save(app, (percent + step) / 100.0);
                }
                "breed_black" => apply_breed_and_save(app, "black"),
                "breed_dafeiyu" => apply_breed_and_save(app, "dafeiyu"),
                "breed_dafeiyu_refined" => apply_breed_and_save(app, "dafeiyu-refined"),
                "breed_white_dragon" => apply_breed_and_save(app, "white-dragon"),
                "breed_white_dragon_ornate" => apply_breed_and_save(app, "white-dragon-ornate"),
                "scale_25" => apply_scale_and_save(app, 0.25),
                "scale_50" => apply_scale_and_save(app, 0.5),
                "scale_75" => apply_scale_and_save(app, 0.75),
                "scale_100" => apply_scale_and_save(app, 1.0),
                "scale_125" => apply_scale_and_save(app, 1.25),
                "scale_150" => apply_scale_and_save(app, 1.5),
                "kb_65" => apply_keyboard_layout_and_save(app, "65"),
                "kb_108" => apply_keyboard_layout_and_save(app, "108"),
                "kb_cat" => apply_keyboard_orientation_and_save(app, "cat"),
                "kb_viewer" => apply_keyboard_orientation_and_save(app, "viewer"),
                "tail_smart" => apply_tail_key_mode_and_save(app, "smart"),
                "tail_custom" => apply_tail_key_mode_and_save(app, "custom"),
                "tail_edge" => apply_tail_key_mode_and_save(app, "edge"),
                "tail_off" => apply_tail_key_mode_and_save(app, "off"),
                "tail_pick_keys" => {
                    set_pet_visible(app, true);
                    let _ = app.emit("kuro-open-tail-picker", ());
                }
                "fps_60" => apply_fps_cap_and_save(app, 0),
                "fps_30" => apply_fps_cap_and_save(app, 30),
                "lang_zh-CN" => apply_language_and_save(app, "zh-CN"),
                "lang_en-US" => apply_language_and_save(app, "en-US"),
                "desktop_shortcut" => {
                    let _ = crate::config::create_desktop_shortcut();
                }
                #[cfg(target_os = "macos")]
                "mac_reset_permissions" => {
                    crate::input_hook::macos_hook::reset_and_request_macos_permissions();
                }
                #[cfg(target_os = "macos")]
                "mac_reconnect_input" => {
                    crate::input_hook::macos_hook::trigger_macos_reconnect();
                }
                #[cfg(target_os = "macos")]
                "mac_diagnose_input" => {
                    crate::input_hook::macos_hook::show_macos_diagnostics_dialog();
                }
                #[cfg(target_os = "macos")]
                "mac_open_input_monitoring" => {
                    crate::input_hook::macos_hook::open_macos_privacy_pane("input_monitoring");
                }
                #[cfg(target_os = "macos")]
                "mac_open_accessibility" => {
                    crate::input_hook::macos_hook::open_macos_privacy_pane("accessibility");
                }
                "reset_pos" => reset_window_position(app),
                "quit" => {
                    shutdown_pet_windows();
                    app.exit(0);
                }
                _ => {
                    #[cfg(windows)]
                    crate::windows_display::handle_menu(app, event.id().as_ref());
                    #[cfg(target_os = "macos")]
                    crate::macos_window::handle_display_menu(app, event.id().as_ref());
                }
            }
        })
        .build(app)?;

    Ok(())
}
