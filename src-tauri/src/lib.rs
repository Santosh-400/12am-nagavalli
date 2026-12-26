#[tauri::command]
fn is_fullscreen(window: tauri::WebviewWindow) -> bool {
  window.is_fullscreen().unwrap_or(false)
}

#[tauri::command]
fn toggle_fullscreen(window: tauri::WebviewWindow) -> Result<bool, String> {
  let current = window.is_fullscreen().map_err(|e| e.to_string())?;
  let next = !current;
  window.set_fullscreen(next).map_err(|e| e.to_string())?;
  Ok(next)
}

#[tauri::command]
fn exit_game(app: tauri::AppHandle) {
  app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![is_fullscreen, toggle_fullscreen, exit_game])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
