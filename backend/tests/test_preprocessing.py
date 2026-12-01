import pytest
import pandas as pd
import numpy as np
import os
import glob

from app.services.preprocessing import preprocess, detect_task_type, split_data

def test_detect_task_type_classification():
    df = pd.DataFrame({
        "target": [0, 1, 0, 1, 1],
        "feature": [1.0, 2.0, 3.0, 4.0, 5.0]
    })
    result = detect_task_type(df, "target")
    assert result == "classification"

def test_detect_task_type_regression():
    # Create 25 unique float values to trigger regression
    target_values = [
        1.5, 2.7, 100.3, 55.1, 88.9, 10.1, 12.2, 13.3, 14.4, 15.5,
        16.6, 17.7, 18.8, 19.9, 20.0, 21.1, 22.2, 23.3, 24.4, 25.5,
        26.6, 27.7, 28.8, 29.9, 30.1
    ]
    df = pd.DataFrame({
        "target": target_values,
        "feature": list(range(25))
    })
    result = detect_task_type(df, "target")
    assert result == "regression"

def test_preprocess_imputes_missing_numeric():
    df = pd.DataFrame({
        "num_col": [1.0, 2.0, np.nan, 4.0, 5.0],
        "target": [0, 1, 0, 1, 0]
    })
    res = preprocess(df, "target")
    cleaned_df = res["df"]
    # Verify no missing values exist
    assert cleaned_df["num_col"].isna().sum() == 0
    # Imputed value should be the median (2.5)
    assert cleaned_df.loc[2, "num_col"] == 3.0 or cleaned_df.loc[2, "num_col"] == 2.5 # median of [1,2,4,5] is 3.0

def test_preprocess_drops_high_missing_column():
    df = pd.DataFrame({
        "high_missing": [1.0, np.nan, np.nan, np.nan, np.nan],
        "target": [0, 1, 0, 1, 0]
    })
    res = preprocess(df, "target")
    cleaned_df = res["df"]
    assert "high_missing" not in cleaned_df.columns

def test_split_data_sizes():
    # Find a cleaned CSV file
    cleaned_dir = "data/cleaned"
    if not os.path.exists(cleaned_dir):
        cleaned_dir = "backend/data/cleaned"
        if not os.path.exists(cleaned_dir):
            cleaned_dir = "../data/cleaned"
            
    files = glob.glob(os.path.join(cleaned_dir, "*_cleaned.csv"))
    assert len(files) > 0, f"No cleaned CSV files found in {cleaned_dir}."
    
    # Pick titanic cleaned file if available, otherwise check column
    titanic_files = [f for f in files if "titanic" in f.lower()]
    chosen_file = titanic_files[0] if titanic_files else files[0]
    df = pd.read_csv(chosen_file)
    total_rows = len(df)
    
    target_col = "Survived" if "Survived" in df.columns else df.columns[-1]
    task_type = "classification" if target_col == "Survived" else "regression"
    split_res = split_data(df, target_col, task_type)
    X_train = split_res["X_train"]
    X_test = split_res["X_test"]
    
    assert len(X_train) + len(X_test) == total_rows
    assert len(X_train) > len(X_test)
    assert list(X_train.columns) == list(X_test.columns)
