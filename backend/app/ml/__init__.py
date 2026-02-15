from typing import Any, Dict, List, Tuple
import datetime as dt
from pathlib import Path
import json
import math

import numpy as np
import joblib

from .anomaly_service import detect_anomalies_rule_based
from .prediction_stub import forecast_naive
from .shap_explain import explain_at_timestamp


_MODEL_PATH = Path(__file__).resolve().parent.parent / "ml_models" / "power_baseline.pkl"
_META_PATH = Path(__file__).resolve().parent.parent / "ml_models" / "power_baseline_meta.json"
_POWER_MODEL: Any = None
_FEATURE_COLS: List[str] | None = None


def get_power_baseline_model() -> Tuple[Any, List[str]]:
    global _POWER_MODEL, _FEATURE_COLS
    if _POWER_MODEL is None:
        try:
            _POWER_MODEL = joblib.load(_MODEL_PATH)
        except Exception:
            _POWER_MODEL = None
    if _FEATURE_COLS is None:
        try:
            with open(_META_PATH, "r") as f:
                meta = json.load(f)
            cols = meta.get("feature_cols") or []
            _FEATURE_COLS = [str(c) for c in cols]
        except Exception:
            _FEATURE_COLS = []
    return _POWER_MODEL, _FEATURE_COLS or []


def build_feature_vector(point: Any, feature_cols: List[str]) -> List[float]:
    ts = point.timestamp
    hour_float = ts.hour + ts.minute / 60.0
    sin_hour = math.sin(2 * math.pi * hour_float / 24.0)
    cos_hour = math.cos(2 * math.pi * hour_float / 24.0)
    irr = float(point.irradiance_wm2 or 0.0)
    active_kw = float(point.active_power_kw or 0.0)
    inv_ac = float(point.inv1_ac_kw or active_kw / 6.0)
    inv_dc = float(point.inv1_dc_kw or (inv_ac / 0.97 if inv_ac > 0 else 0.0))
    if inv_dc > 0:
        inv_eff = float(point.inv1_eff or inv_ac / inv_dc)
    else:
        inv_eff = float(point.inv1_eff or 0.97)
    if irr > 0:
        power_to_irr = active_kw / (irr / 1000.0)
    else:
        power_to_irr = 0.0

    base = {
        "irradiance_wm2": irr,
        "temp_c": float(point.temp_c or 25.0),
        "humidity": float(point.humidity or 50.0),
        "wind_mps": float(point.wind_mps or 1.0),
        "rain_prob": float(point.rain_prob or 0.0),
        "inv1_ac_kw": inv_ac,
        "inv1_dc_kw": inv_dc,
        "inv1_eff": inv_eff,
        "sin_hour": sin_hour,
        "cos_hour": cos_hour,
        "power_to_irr": power_to_irr,
    }
    return [float(base.get(name, 0.0)) for name in feature_cols]


def predict_baseline_kw(point: Any) -> Dict[str, float]:
    model, cols = get_power_baseline_model()
    if model is None or not cols:
        return {"expected_kw": float(point.active_power_kw or 0.0)}
    x = np.array([build_feature_vector(point, cols)], dtype=float)
    y = model.predict(x)
    expected = float(y[0])
    return {"expected_kw": expected}


class MLService:
    @staticmethod
    def get_health_score(plant_id: int, tenant_id: int) -> float:
        try:
            anomalies = detect_anomalies_rule_based(plant_id, tenant_id) or []
            penalty = min(len(anomalies) * 1.5, 30.0)
            return max(0.0, min(100.0, 98.5 - penalty))
        except Exception:
            return 98.4

    @staticmethod
    def get_forecast(plant_id: int, tenant_id: int, horizon: int = 24) -> List[Dict[str, Any]]:
        return forecast_naive(plant_id, tenant_id, horizon=horizon)

    @staticmethod
    def detect_anomalies(plant_id: int, tenant_id: int) -> List[Dict[str, Any]]:
        return detect_anomalies_rule_based(plant_id, tenant_id)

    @staticmethod
    def explain(plant_id: int, tenant_id: int, timestamp: dt.datetime) -> Dict[str, Any]:
        return explain_at_timestamp(plant_id, tenant_id, timestamp)
