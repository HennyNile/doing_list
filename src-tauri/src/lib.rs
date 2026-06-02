use base64::{engine::general_purpose::STANDARD, Engine as _};
use rfd::FileDialog;
use serde::{Deserialize, Serialize};
use std::{
  fs,
  path::{Path, PathBuf},
  time::{SystemTime, UNIX_EPOCH},
};

#[derive(Debug, Serialize, Deserialize)]
struct StorageConfig {
  data_file_path: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct DataStorageInfo {
  data_file_path: String,
  config_path: String,
  uses_default_location: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct InitializeDataStorageResponse {
  data_file_path: String,
  config_path: String,
  uses_default_location: bool,
  payload: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct InitializeAppearanceStorageResponse {
  appearance_file_path: String,
  payload: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct UploadedBackgroundFile {
  id: String,
  label: String,
  file_path: String,
  created_at: String,
}

#[tauri::command]
fn initialize_data_storage(initial_payload: String) -> Result<InitializeDataStorageResponse, String> {
  let config_path = storage_config_path()?;
  let default_data_path = default_data_file_path()?;
  let config = read_or_create_storage_config(&config_path, &default_data_path)?;
  let data_path = PathBuf::from(&config.data_file_path);

  if !data_path.exists() {
    write_text_file(&data_path, &initial_payload)?;
  }

  let payload = fs::read_to_string(&data_path).unwrap_or(initial_payload);

  Ok(InitializeDataStorageResponse {
    data_file_path: data_path.to_string_lossy().to_string(),
    config_path: config_path.to_string_lossy().to_string(),
    uses_default_location: data_path == default_data_path,
    payload,
  })
}

#[tauri::command]
fn select_data_file(current_path: Option<String>) -> Result<Option<String>, String> {
  let default_path = current_path
    .map(PathBuf::from)
    .unwrap_or(default_data_file_path()?);

  let mut dialog = FileDialog::new()
    .add_filter("JSON", &["json"])
    .set_title("选择并行任务舱的数据文件")
    .set_file_name("并行任务舱数据.json");

  if let Some(parent) = default_path.parent() {
    dialog = dialog.set_directory(parent);
  }

  Ok(dialog.save_file().map(|path| path.to_string_lossy().to_string()))
}

#[tauri::command]
fn update_data_storage_location(path: String, payload: String) -> Result<DataStorageInfo, String> {
  let data_path = PathBuf::from(path);
  let config_path = storage_config_path()?;
  let default_data_path = default_data_file_path()?;

  write_text_file(&data_path, &payload)?;
  write_storage_config(
    &config_path,
    &StorageConfig {
      data_file_path: data_path.to_string_lossy().to_string(),
    },
  )?;

  Ok(DataStorageInfo {
    data_file_path: data_path.to_string_lossy().to_string(),
    config_path: config_path.to_string_lossy().to_string(),
    uses_default_location: data_path == default_data_path,
  })
}

#[tauri::command]
fn write_data_storage(path: String, payload: String) -> Result<(), String> {
  write_text_file(&PathBuf::from(path), &payload)
}

#[tauri::command]
fn initialize_appearance_storage(initial_payload: String) -> Result<InitializeAppearanceStorageResponse, String> {
  let appearance_path = appearance_config_path()?;

  if !appearance_path.exists() {
    write_text_file(&appearance_path, &initial_payload)?;
  }

  let payload = fs::read_to_string(&appearance_path).unwrap_or(initial_payload);

  Ok(InitializeAppearanceStorageResponse {
    appearance_file_path: appearance_path.to_string_lossy().to_string(),
    payload,
  })
}

#[tauri::command]
fn write_appearance_storage(payload: String) -> Result<(), String> {
  write_text_file(&appearance_config_path()?, &payload)
}

#[tauri::command]
fn save_uploaded_background(data_url: String) -> Result<UploadedBackgroundFile, String> {
  let (extension, bytes) = decode_data_url(&data_url)?;
  let timestamp = unix_timestamp_millis()?;
  let id = format!("bg-{timestamp}");
  let created_at = timestamp.to_string();
  let file_name = format!("{id}.{extension}");
  let file_path = backgrounds_dir()?.join(&file_name);

  write_file(&file_path, bytes)?;

  Ok(UploadedBackgroundFile {
    id,
    label: format!("已上传 {}", file_name),
    file_path: file_path.to_string_lossy().to_string(),
    created_at,
  })
}

#[tauri::command]
fn delete_uploaded_background(file_path: String) -> Result<(), String> {
  let target = PathBuf::from(file_path);
  let backgrounds_root = backgrounds_dir()?;

  if !target.starts_with(&backgrounds_root) {
    return Err("只能删除数据目录中的背景图片".to_string());
  }

  if target.exists() {
    fs::remove_file(&target).map_err(|error| format!("删除背景图片失败: {error}"))?;
  }

  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![
      initialize_data_storage,
      select_data_file,
      update_data_storage_location,
      write_data_storage,
      initialize_appearance_storage,
      write_appearance_storage,
      save_uploaded_background,
      delete_uploaded_background
    ])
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
    .expect("error while running tauri application");
}

fn storage_root_dir() -> Result<PathBuf, String> {
  let home = std::env::var("HOME").map_err(|_| "无法获取 HOME 目录".to_string())?;
  let path = PathBuf::from(home).join("Documents").join("并行任务舱");
  fs::create_dir_all(&path).map_err(|error| format!("创建数据目录失败: {error}"))?;
  Ok(path)
}

fn storage_config_path() -> Result<PathBuf, String> {
  Ok(storage_root_dir()?.join("storage-config.json"))
}

fn default_data_file_path() -> Result<PathBuf, String> {
  Ok(storage_root_dir()?.join("并行任务舱数据.json"))
}

fn current_data_file_path() -> Result<PathBuf, String> {
  let config_path = storage_config_path()?;
  let default_data_path = default_data_file_path()?;
  let config = read_or_create_storage_config(&config_path, &default_data_path)?;

  Ok(PathBuf::from(config.data_file_path))
}

fn current_data_dir() -> Result<PathBuf, String> {
  let data_file_path = current_data_file_path()?;

  data_file_path
    .parent()
    .map(Path::to_path_buf)
    .ok_or_else(|| "无法确定当前数据目录".to_string())
}

fn appearance_config_path() -> Result<PathBuf, String> {
  Ok(current_data_dir()?.join("appearance-config.json"))
}

fn backgrounds_dir() -> Result<PathBuf, String> {
  let path = current_data_dir()?.join("backgrounds");
  fs::create_dir_all(&path).map_err(|error| format!("创建背景目录失败: {error}"))?;
  Ok(path)
}

fn read_or_create_storage_config(config_path: &Path, default_data_path: &Path) -> Result<StorageConfig, String> {
  if config_path.exists() {
    let raw = fs::read_to_string(config_path).map_err(|error| format!("读取数据配置失败: {error}"))?;
    if let Ok(config) = serde_json::from_str::<StorageConfig>(&raw) {
      return Ok(config);
    }
  }

  let config = StorageConfig {
    data_file_path: default_data_path.to_string_lossy().to_string(),
  };
  write_storage_config(config_path, &config)?;
  Ok(config)
}

fn write_storage_config(path: &Path, config: &StorageConfig) -> Result<(), String> {
  let content = serde_json::to_string_pretty(config).map_err(|error| format!("序列化数据配置失败: {error}"))?;
  write_file(path, content)
}

fn write_text_file(path: &Path, content: &str) -> Result<(), String> {
  write_file(path, content)
}

fn write_file(path: &Path, content: impl AsRef<[u8]>) -> Result<(), String> {
  if let Some(parent) = path.parent() {
    fs::create_dir_all(parent).map_err(|error| format!("创建目录失败: {error}"))?;
  }
  fs::write(path, content).map_err(|error| format!("写入文件失败: {error}"))
}

fn decode_data_url(data_url: &str) -> Result<(String, Vec<u8>), String> {
  let (header, encoded) = data_url
    .split_once(',')
    .ok_or_else(|| "图片数据格式不正确".to_string())?;

  if !header.contains(";base64") {
    return Err("当前只支持 base64 图片数据".to_string());
  }

  let extension = if header.contains("image/png") {
    "png"
  } else if header.contains("image/webp") {
    "webp"
  } else if header.contains("image/gif") {
    "gif"
  } else {
    "jpg"
  };

  let bytes = STANDARD
    .decode(encoded)
    .map_err(|error| format!("解码图片失败: {error}"))?;

  Ok((extension.to_string(), bytes))
}

fn unix_timestamp_millis() -> Result<u128, String> {
  SystemTime::now()
    .duration_since(UNIX_EPOCH)
    .map(|duration| duration.as_millis())
    .map_err(|error| format!("获取当前时间失败: {error}"))
}
