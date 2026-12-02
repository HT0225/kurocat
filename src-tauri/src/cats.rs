use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatSpot {
    /// "head" | "body" | "leftArm" | "rightArm"
    pub part: String,
    /// Normalized offset (-1..1 for head/body; 0..1 along arm from shoulder to paw)
    pub x: f64,
    /// Normalized vertical offset (-1..1 for head/body; lateral px for arm)
    pub y: f64,
    pub rx: f64,
    pub ry: f64,
    #[serde(default)]
    pub rotation: f64,
    pub color: String,
    #[serde(default = "default_opacity")]
    pub opacity: f64,
}

fn default_opacity() -> f64 {
    0.85
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatSkinConfig {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub emoji: Option<String>,
    #[serde(default)]
    pub builtin: bool,

    // Core fur & outline
    pub fur_color: String,
    #[serde(default)]
    pub fur_secondary_color: Option<String>,
    #[serde(default)]
    pub outline_color: Option<String>,
    #[serde(default)]
    pub leg_line_color: Option<String>,

    // Pattern preset: "solid" | "bicolor" | "tuxedo" | "tabby" | "calico" | "siamese"
    #[serde(default)]
    pub pattern: Option<String>,
    #[serde(default)]
    pub mask_color: Option<String>,
    #[serde(default)]
    pub forehead_bridge_color: Option<String>,
    #[serde(default)]
    pub flank_color: Option<String>,
    #[serde(default)]
    pub belly_bib_color: Option<String>,
    #[serde(default)]
    pub stripe_color: Option<String>,
    #[serde(default)]
    pub calico_patch_color: Option<String>,

    // Ears
    #[serde(default)]
    pub ear_outer_color: Option<String>,
    #[serde(default)]
    pub ear_tip_color: Option<String>,
    #[serde(default)]
    pub ear_inner_color: Option<String>,
    #[serde(default)]
    pub ear_tuft_color: Option<String>,

    // Tail
    #[serde(default)]
    pub tail_color: Option<String>,
    #[serde(default)]
    pub tail_tip_color: Option<String>,
    #[serde(default)]
    pub tail_fluffy: Option<bool>,
    #[serde(default)]
    pub tail_stripes: Option<bool>,

    // Eyes & face
    #[serde(default = "default_eye_top")]
    pub eye_color_top: String,
    #[serde(default)]
    pub eye_color_bottom: Option<String>,
    #[serde(default)]
    pub pupil_color: Option<String>,
    #[serde(default)]
    pub eye_catchlight: Option<bool>,
    #[serde(default)]
    pub eye_rim_color: Option<String>,
    #[serde(default)]
    pub squint_color: Option<String>,
    #[serde(default)]
    pub squint_glow_color: Option<String>,
    #[serde(default)]
    pub nose_color: Option<String>,
    #[serde(default)]
    pub mouth_color: Option<String>,
    #[serde(default)]
    pub blush_color: Option<String>,
    #[serde(default)]
    pub whisker_color: Option<String>,

    // Arms & paws
    #[serde(default)]
    pub arm_color: Option<String>,
    #[serde(default)]
    pub paw_color: Option<String>,
    #[serde(default)]
    pub paw_outline_color: Option<String>,
    #[serde(default)]
    pub arm_crease_color: Option<String>,

    // Keyboard & mouse accent theme
    #[serde(default)]
    pub accent_color: Option<String>,
    #[serde(default)]
    pub accent_side_color: Option<String>,

    // Optional contour & facial silhouette overrides (v5.1.3+; omit to keep classic round cat!)
    // faceShape: "round" | "square" | "wide" | "fox" | "oval"
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub face_shape: Option<String>,
    // Horizontal head width multiplier (0.78..=1.32, default 1.0)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub head_width: Option<f64>,
    // Cheek/jawline squareness (0.0..=1.0; e.g. 0.85-0.95 for Tibetan fox square face)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub jaw_squareness: Option<f64>,
    // earShape: "cat" | "round" | "tall" | "small" | "wide"
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ear_shape: Option<String>,
    // Ear size scale multiplier (0.55..=1.55, default 1.0)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ear_scale: Option<f64>,
    // Resting upper-eyelid droop / half-lidded cool gaze (0.0..=0.75; e.g. 0.45 for Tibetan fox)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub eye_squint: Option<f64>,
    // Torso chubbiness multiplier (0.80..=1.25, default 1.0)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub body_chubbiness: Option<f64>,

    // Unique pet birthmarks / patches
    #[serde(default)]
    pub spots: Vec<CatSpot>,
}

fn default_eye_top() -> String {
    "#d4f044".to_string()
}

pub fn cats_path() -> PathBuf {
    crate::config::app_data_dir().join("cats.json")
}

pub const CAT_IDS: [&str; 5] = ["black", "dafeiyu", "dafeiyu-refined", "white-dragon", "white-dragon-ornate"];

pub fn supported_cat_id(raw: &str) -> Option<&'static str> {
    CAT_IDS.into_iter().find(|id| id.eq_ignore_ascii_case(raw.trim()))
}

fn require_cat_id(raw: &str) -> Result<&'static str, String> {
    supported_cat_id(raw).ok_or_else(|| format!("Unknown cat ID '{raw}'. Available IDs: {CAT_IDS:?}"))
}

pub fn builtin_cats() -> Vec<CatSkinConfig> {
    vec![
        CatSkinConfig {
            id: "black".to_string(),
            name: "小黑猫".to_string(),
            emoji: Some("🐈‍⬛".to_string()),
            builtin: true,
            fur_color: "#141314".to_string(),
            fur_secondary_color: None,
            outline_color: None,
            leg_line_color: Some("rgba(210, 212, 216, 0.64)".to_string()),
            pattern: Some("solid".to_string()),
            mask_color: None,
            forehead_bridge_color: None,
            flank_color: None,
            belly_bib_color: None,
            stripe_color: None,
            calico_patch_color: None,
            ear_outer_color: Some("#141314".to_string()),
            ear_tip_color: None,
            ear_inner_color: None,
            ear_tuft_color: None,
            tail_color: Some("#141314".to_string()),
            tail_tip_color: None,
            tail_fluffy: Some(false),
            tail_stripes: Some(false),
            eye_color_top: "#d4f044".to_string(),
            eye_color_bottom: Some("#d4f044".to_string()),
            pupil_color: Some("#0e0e10".to_string()),
            eye_catchlight: Some(false),
            eye_rim_color: None,
            squint_color: Some("#d4f044".to_string()),
            squint_glow_color: None,
            nose_color: None,
            mouth_color: None,
            blush_color: None,
            whisker_color: Some("rgba(205, 208, 214, 0.54)".to_string()),
            arm_color: Some("#141314".to_string()),
            paw_color: Some("#141314".to_string()),
            paw_outline_color: None,
            arm_crease_color: Some("rgba(216, 218, 222, 0.64)".to_string()),
            accent_color: Some("#d2f244".to_string()),
            accent_side_color: Some("#8cb014".to_string()),
            face_shape: None,
            head_width: None,
            jaw_squareness: None,
            ear_shape: None,
            ear_scale: None,
            eye_squint: None,
            body_chubbiness: None,
            spots: vec![],
        },
        CatSkinConfig {
            id: "dafeiyu".to_string(),
            name: "大肥鱼".to_string(),
            emoji: Some("🐳".to_string()),
            builtin: true,
            fur_color: "#2957a4".to_string(),
            fur_secondary_color: Some("#1d3269".to_string()),
            outline_color: Some("#16203d".to_string()),
            leg_line_color: None,
            pattern: Some("solid".to_string()),
            mask_color: None,
            forehead_bridge_color: None,
            flank_color: None,
            belly_bib_color: None,
            stripe_color: None,
            calico_patch_color: None,
            ear_outer_color: None,
            ear_tip_color: None,
            ear_inner_color: None,
            ear_tuft_color: None,
            tail_color: Some("#2957a4".to_string()),
            tail_tip_color: Some("#5cc8ff".to_string()),
            tail_fluffy: Some(false),
            tail_stripes: Some(false),
            eye_color_top: "#2563eb".to_string(),
            eye_color_bottom: Some("#5cc8ff".to_string()),
            pupil_color: Some("#101b36".to_string()),
            eye_catchlight: Some(true),
            eye_rim_color: None,
            squint_color: Some("#1e293b".to_string()),
            squint_glow_color: None,
            nose_color: None,
            mouth_color: None,
            blush_color: Some("#ff6e94".to_string()),
            whisker_color: None,
            arm_color: Some("#232745".to_string()),
            paw_color: Some("#fde7df".to_string()),
            paw_outline_color: Some("#3d2c35".to_string()),
            arm_crease_color: None,
            accent_color: Some("#5cc8ff".to_string()),
            accent_side_color: Some("#2563eb".to_string()),
            face_shape: None,
            head_width: None,
            jaw_squareness: None,
            ear_shape: None,
            ear_scale: None,
            eye_squint: None,
            body_chubbiness: None,
            spots: vec![],
        },
        CatSkinConfig {
            id: "dafeiyu-refined".to_string(),
            name: "大肥鱼·精绘".to_string(),
            emoji: Some("🐳".to_string()),
            builtin: true,
            fur_color: "#3c5894".to_string(),
            eye_color_top: "#295aa8".to_string(),
            accent_color: Some("#5cc8ff".to_string()),
            accent_side_color: Some("#2563eb".to_string()),
            ..CatSkinConfig::default()
        },
        CatSkinConfig {
            id: "white-dragon".to_string(),
            name: "白毛小龙娘".to_string(),
            emoji: Some("🐉".to_string()),
            builtin: true,
            fur_color: "#ded3ed".to_string(),
            eye_color_top: "#7653aa".to_string(),
            accent_color: Some("#c9a6f5".to_string()),
            accent_side_color: Some("#8056bb".to_string()),
            ..CatSkinConfig::default()
        },
        CatSkinConfig {
            id: "white-dragon-ornate".to_string(),
            name: "白龙·绮装".to_string(),
            emoji: Some("🐉".to_string()),
            builtin: true,
            fur_color: "#e4daf4".to_string(),
            eye_color_top: "#7653aa".to_string(),
            accent_color: Some("#c9a6f5".to_string()),
            accent_side_color: Some("#8056bb".to_string()),
            ..CatSkinConfig::default()
        },
    ]
}

fn load_stored_cats() -> Result<Vec<serde_json::Value>, String> {
    match fs::read_to_string(cats_path()) {
        Ok(content) => serde_json::from_str(&content).map_err(|e| e.to_string()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Vec::new()),
        Err(e) => Err(e.to_string()),
    }
}

fn save_custom_cats(cats: &[serde_json::Value]) -> Result<(), String> {
    static NEXT_WRITE: AtomicUsize = AtomicUsize::new(0);
    let path = cats_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(cats).map_err(|e| e.to_string())?;
    let write_id = NEXT_WRITE.fetch_add(1, Ordering::Relaxed);
    let tmp_path = path.with_extension(format!("json.{}.{write_id}.tmp", std::process::id()));
    let res = fs::write(&tmp_path, json).and_then(|()| fs::rename(&tmp_path, &path));
    if res.is_err() {
        let _ = fs::remove_file(&tmp_path);
    }
    res.map_err(|e| e.to_string())
}

pub fn all_cats() -> Vec<CatSkinConfig> {
    let mut list = builtin_cats();
    for entry in load_stored_cats().unwrap_or_default() {
        let Some(id) = entry.get("id").and_then(|id| id.as_str()).and_then(supported_cat_id) else {
            continue;
        };
        if let Ok(mut skin) = serde_json::from_value::<CatSkinConfig>(entry) {
            skin.id = id.to_string();
            skin.builtin = false;
            if let Some(slot) = list.iter_mut().find(|skin| skin.id == id) {
                *slot = skin;
            }
        }
    }
    list
}

fn is_valid_css_color(raw: &str) -> bool {
    let s = raw.trim();
    if let Some(hex) = s.strip_prefix('#') {
        return matches!(hex.len(), 3 | 6) && hex.chars().all(|c| c.is_ascii_hexdigit());
    }
    let lower = s.to_ascii_lowercase();
    if (lower.starts_with("rgb(") || lower.starts_with("rgba(")) && lower.ends_with(')') {
        return s.len() <= 48;
    }
    false
}

fn validate_opt_color(field: &str, val: &mut Option<String>) -> Result<(), String> {
    if let Some(raw) = val.as_mut() {
        let trimmed = raw.trim().to_string();
        if trimmed.is_empty() {
            *val = None;
            return Ok(());
        }
        if !is_valid_css_color(&trimmed) {
            return Err(format!(
                "Invalid color '{}' for '{}'. Expected #RGB, #RRGGBB, rgb(...), or rgba(...).",
                trimmed, field
            ));
        }
        *raw = trimmed;
    }
    Ok(())
}

pub fn normalize_face_shape(raw: &str) -> Option<String> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "round" | "default" | "cat" => Some("round".to_string()),
        "square" | "box" | "tibetan-fox" | "fox-square" => Some("square".to_string()),
        "wide" | "tiger" | "broad" | "bear" => Some("wide".to_string()),
        "fox" | "pointed" | "slim" | "v" => Some("fox".to_string()),
        "oval" | "tall" | "long" => Some("oval".to_string()),
        _ => None,
    }
}

pub fn normalize_ear_shape(raw: &str) -> Option<String> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "cat" | "default" | "pointed" => Some("cat".to_string()),
        "round" | "bear" | "tiger" | "panda" => Some("round".to_string()),
        "tall" | "fox" | "rabbit" | "bunny" | "long" => Some("tall".to_string()),
        "small" | "short" | "tiny" | "folded" => Some("small".to_string()),
        "wide" | "fennec" | "flare" => Some("wide".to_string()),
        _ => None,
    }
}

pub fn sanitize_and_validate_cat(cat: &mut CatSkinConfig) -> Result<(), String> {
    cat.id = require_cat_id(&cat.id)?.to_string();
    if cat.name.trim().is_empty() {
        cat.name = cat.id.clone();
    } else {
        cat.name = cat.name.trim().chars().take(40).collect();
    }
    cat.builtin = false;

    cat.fur_color = cat.fur_color.trim().to_string();
    if !is_valid_css_color(&cat.fur_color) {
        return Err(format!(
            "Invalid color '{}' for 'furColor'. Expected #RGB, #RRGGBB, rgb(...), or rgba(...).",
            cat.fur_color
        ));
    }
    cat.eye_color_top = cat.eye_color_top.trim().to_string();
    if cat.eye_color_top.is_empty() {
        cat.eye_color_top = default_eye_top();
    } else if !is_valid_css_color(&cat.eye_color_top) {
        return Err(format!(
            "Invalid color '{}' for 'eyeColorTop'. Expected #RGB, #RRGGBB, rgb(...), or rgba(...).",
            cat.eye_color_top
        ));
    }

    validate_opt_color("furSecondaryColor", &mut cat.fur_secondary_color)?;
    validate_opt_color("outlineColor", &mut cat.outline_color)?;
    validate_opt_color("legLineColor", &mut cat.leg_line_color)?;
    validate_opt_color("maskColor", &mut cat.mask_color)?;
    validate_opt_color("foreheadBridgeColor", &mut cat.forehead_bridge_color)?;
    validate_opt_color("flankColor", &mut cat.flank_color)?;
    validate_opt_color("bellyBibColor", &mut cat.belly_bib_color)?;
    validate_opt_color("stripeColor", &mut cat.stripe_color)?;
    validate_opt_color("calicoPatchColor", &mut cat.calico_patch_color)?;
    validate_opt_color("earOuterColor", &mut cat.ear_outer_color)?;
    validate_opt_color("earTipColor", &mut cat.ear_tip_color)?;
    validate_opt_color("earInnerColor", &mut cat.ear_inner_color)?;
    validate_opt_color("earTuftColor", &mut cat.ear_tuft_color)?;
    validate_opt_color("tailColor", &mut cat.tail_color)?;
    validate_opt_color("tailTipColor", &mut cat.tail_tip_color)?;
    validate_opt_color("eyeColorBottom", &mut cat.eye_color_bottom)?;
    validate_opt_color("pupilColor", &mut cat.pupil_color)?;
    validate_opt_color("eyeRimColor", &mut cat.eye_rim_color)?;
    validate_opt_color("squintColor", &mut cat.squint_color)?;
    validate_opt_color("squintGlowColor", &mut cat.squint_glow_color)?;
    validate_opt_color("noseColor", &mut cat.nose_color)?;
    validate_opt_color("mouthColor", &mut cat.mouth_color)?;
    validate_opt_color("blushColor", &mut cat.blush_color)?;
    validate_opt_color("whiskerColor", &mut cat.whisker_color)?;
    validate_opt_color("armColor", &mut cat.arm_color)?;
    validate_opt_color("pawColor", &mut cat.paw_color)?;
    validate_opt_color("pawOutlineColor", &mut cat.paw_outline_color)?;
    validate_opt_color("armCreaseColor", &mut cat.arm_crease_color)?;
    validate_opt_color("accentColor", &mut cat.accent_color)?;
    validate_opt_color("accentSideColor", &mut cat.accent_side_color)?;

    if let Some(pat) = cat.pattern.as_deref() {
        let clean = pat.trim().to_ascii_lowercase();
        cat.pattern = match clean.as_str() {
            "solid" | "bicolor" | "tuxedo" | "tabby" | "calico" | "siamese" => Some(clean),
            "" => None,
            _ => {
                return Err(format!(
                    "Invalid pattern '{}'. Expected one of: solid, bicolor, tuxedo, tabby, calico, siamese.",
                    pat
                ));
            }
        };
    }

    if let Some(fs_raw) = cat.face_shape.as_deref() {
        if fs_raw.trim().is_empty() {
            cat.face_shape = None;
        } else if let Some(norm) = normalize_face_shape(fs_raw) {
            cat.face_shape = Some(norm);
        } else {
            return Err(format!(
                "Invalid faceShape '{}'. Expected one of: round, square, wide, fox, oval.",
                fs_raw
            ));
        }
    }
    if let Some(es_raw) = cat.ear_shape.as_deref() {
        if es_raw.trim().is_empty() {
            cat.ear_shape = None;
        } else if let Some(norm) = normalize_ear_shape(es_raw) {
            cat.ear_shape = Some(norm);
        } else {
            return Err(format!(
                "Invalid earShape '{}'. Expected one of: cat, round, tall, small, wide.",
                es_raw
            ));
        }
    }

    cat.head_width = cat.head_width.map(|v| v.clamp(0.78, 1.32));
    cat.jaw_squareness = cat.jaw_squareness.map(|v| v.clamp(0.0, 1.0));
    cat.ear_scale = cat.ear_scale.map(|v| v.clamp(0.55, 1.55));
    cat.eye_squint = cat.eye_squint.map(|v| v.clamp(0.0, 0.75));
    cat.body_chubbiness = cat.body_chubbiness.map(|v| v.clamp(0.80, 1.25));

    for (idx, spot) in cat.spots.iter_mut().enumerate() {
        spot.color = spot.color.trim().to_string();
        if !is_valid_css_color(&spot.color) {
            return Err(format!(
                "Invalid color '{}' for 'spots[{}].color'.",
                spot.color, idx
            ));
        }
        if !matches!(spot.part.as_str(), "head" | "body" | "leftArm" | "rightArm") {
            return Err(format!(
                "Invalid part '{}' for 'spots[{}].part'. Expected head, body, leftArm, or rightArm.",
                spot.part, idx
            ));
        }
        spot.rx = spot.rx.clamp(1.5, 90.0);
        spot.ry = spot.ry.clamp(1.5, 90.0);
        spot.opacity = spot.opacity.clamp(0.05, 1.0);
    }
    Ok(())
}

pub fn upsert_custom_cat(mut cat: CatSkinConfig) -> Result<CatSkinConfig, String> {
    sanitize_and_validate_cat(&mut cat)?;

    update_override(&cat.id, Some(&cat))?;
    Ok(cat)
}

/// Partial update: merges only the provided JSON fields onto an existing cat (custom or built-in).
pub fn patch_custom_cat(
    id: &str,
    patch: &serde_json::Map<String, serde_json::Value>,
) -> Result<CatSkinConfig, String> {
    let clean_id = require_cat_id(id)?;
    let existing = all_cats()
        .into_iter()
        .find(|c| c.id == clean_id)
        .ok_or_else(|| format!("Cat '{}' not found.", clean_id))?;

    let mut base = serde_json::to_value(&existing).map_err(|e| e.to_string())?;
    let Some(obj) = base.as_object_mut() else {
        return Err("Internal serialization error".to_string());
    };
    for (k, v) in patch {
        if k == "id" || k == "builtin" {
            continue;
        }
        obj.insert(k.clone(), v.clone());
    }
    let parsed: CatSkinConfig =
        serde_json::from_value(base).map_err(|e| format!("Invalid patch field: {}", e))?;
    upsert_custom_cat(parsed)
}

fn update_override(id: &str, skin: Option<&CatSkinConfig>) -> Result<bool, String> {
    // Keep unlisted legacy records intact when either supported role is edited.
    let id = require_cat_id(id)?;
    let mut entries = load_stored_cats()?;
    let old_len = entries.len();
    entries.retain(|entry| {
        entry.get("id").and_then(|v| v.as_str()).and_then(supported_cat_id) != Some(id)
    });
    if let Some(skin) = skin {
        entries.push(serde_json::to_value(skin).map_err(|e| e.to_string())?);
    } else if entries.len() == old_len {
        return Ok(false);
    }
    save_custom_cats(&entries)?;
    Ok(true)
}

pub fn delete_custom_cat(id: &str) -> Result<bool, String> {
    update_override(id, None)
}

pub fn cat_schema_guide() -> serde_json::Value {
    serde_json::json!({
        "description": "KuroCat role and skin settings. The classic black cat renders configurable skin fields. Illustrated roles use fixed artwork.",
        "patterns": {
            "solid": "Single coat color (e.g., British Shorthair blue, white Persian, golden chinchilla, black cat, capybara)",
            "bicolor": "Ragdoll / bicolor inverted-V face mask (uses maskColor, foreheadBridgeColor, flankColor)",
            "tuxedo": "Dark hood & back with clean light chin/chest bib and mittens (uses furColor + bellyBibColor + pawColor)",
            "tabby": "Forehead M stripes, cheek stripes, back/flank stripes, and ringed tail (uses furColor + stripeColor + bellyBibColor + tailStripes: true)",
            "calico": "Creamy white base with asymmetric warm orange & dark espresso patches (uses furColor + maskColor + calicoPatchColor)",
            "siamese": "Creamy body with dark seal/chocolate face mask, dark ears, dark paws, dark tail, sapphire eyes"
        },
        "contourOptions": {
            "faceShape": {
                "values": ["round", "square", "wide", "fox", "oval"],
                "guide": "round = classic chubby cat; square = boxy Tibetan fox (藏狐方脸); wide = bold broad tiger/bear/lion cheeks (老虎宽腮); fox = sleek tapered fox/shiba chin; oval = taller bunny/capybara face"
            },
            "headWidth": "Optional horizontal head width multiplier (0.78..1.32, default 1.0)",
            "jawSquareness": "Optional jaw/cheek angularity (0.0..1.0; 0.85..0.95 creates a crisp square face)",
            "earShape": {
                "values": ["cat", "round", "tall", "small", "wide"],
                "guide": "cat = classic pointed cat ears; round = tiger/panda/bear/capybara round ears; tall = fox/bunny/corgi tall ears; small = Tibetan fox compact low ears; wide = fennec/caracal flared ears"
            },
            "earScale": "Optional ear size multiplier (0.55..1.55, default 1.0)",
            "eyeSquint": "Optional resting upper-eyelid droop (0.0..0.75; e.g. 0.45..0.55 for Tibetan fox deadpan half-lidded gaze, 0.18 for cool tiger)",
            "bodyChubbiness": "Optional torso fullness multiplier (0.80..1.25, default 1.0)"
        },
        "spotsGuide": {
            "maxIn3D": 16,
            "units": "For 'head' and 'body': x and y are normalized (-1.0..1.0; +x right, +y down in 2D and auto-mirrored in 3D). For 'leftArm'/'rightArm': x is 0.0..1.0 shoulder-to-paw. IMPORTANT: rx and ry are in 2D canvas pixels (recommended 6..42; e.g. 14 is a medium spot, 28 is a big patch).",
            "tip": "Use a listed role ID to select a role. BigFish and White Dragon Girl styles use their own illustrations."
        },
        "examples": {
            "patch": { "id": "black", "patch": { "eyeColorTop": "#d4f044", "accentColor": "#d2f244" } }
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_colors_and_clamps_contour_fields() {
        let mut cat = builtin_cats().remove(0);
        assert_eq!(supported_cat_id("ragdoll"), None);
        assert_eq!(supported_cat_id(" DaFeiYu "), Some("dafeiyu"));
        cat.face_shape = Some("SQUARE".to_string());
        cat.ear_shape = Some("Small".to_string());
        cat.head_width = Some(2.5);
        cat.jaw_squareness = Some(1.4);
        cat.ear_scale = Some(0.1);
        cat.eye_squint = Some(0.95);
        cat.body_chubbiness = Some(2.0);
        sanitize_and_validate_cat(&mut cat).expect("valid custom cat should pass");
        assert_eq!(cat.face_shape.as_deref(), Some("square"));
        assert_eq!(cat.ear_shape.as_deref(), Some("small"));
        assert_eq!(cat.head_width, Some(1.32));
        assert_eq!(cat.jaw_squareness, Some(1.0));
        assert_eq!(cat.ear_scale, Some(0.55));
        assert_eq!(cat.eye_squint, Some(0.75));
        assert_eq!(cat.body_chubbiness, Some(1.25));

        cat.fur_color = "not-a-color".to_string();
        assert!(sanitize_and_validate_cat(&mut cat).is_err());
    }
}
