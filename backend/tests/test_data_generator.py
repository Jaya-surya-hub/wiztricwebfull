import pytest
import os
import pandas as pd
from app.data_generator import generate_synthetic_data, DATA_DIR

def test_generate_synthetic_data():
    # Clean up first
    files = [
        "combined_Active Power_data_export.csv",
        "combined_Daily Yield_data_export.csv",
        "weather_data.csv"
    ]
    for f in files:
        path = os.path.join(DATA_DIR, f)
        if os.path.exists(path):
            os.remove(path)
            
    # Generate small sample
    generate_synthetic_data(days=2)
    
    for f in files:
        path = os.path.join(DATA_DIR, f)
        assert os.path.exists(path), f"File {f} was not created"
        
        df = pd.read_csv(path)
        assert not df.empty
        if "weather" in f:
            assert "irradiance" in df.columns
        else:
            assert "Date" in df.columns
            assert len(df.columns) == 97 # Date + 96 intervals

def test_data_ranges():
    power_path = os.path.join(DATA_DIR, "combined_Active Power_data_export.csv")
    df = pd.read_csv(power_path)
    
    # Power should not be negative
    numeric_cols = df.columns[1:]
    assert (df[numeric_cols] >= 0).all().all()
    
    # Peak power should be within reasonable range
    assert df[numeric_cols].max().max() > 400
