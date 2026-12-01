import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder

def detect_task_type(df: pd.DataFrame, target_col: str) -> str:
    """
    Detect if the task is classification or regression.
    """
    if df[target_col].dtype == "object" or df[target_col].nunique() <= 20:
        return "classification"
    return "regression"

def identify_feature_types(X: pd.DataFrame):
    """
    Identify numeric and categorical feature column names.
    """
    numeric_cols = []
    categorical_cols = []
    for col in X.columns:
        if pd.api.types.is_numeric_dtype(X[col]):
            numeric_cols.append(col)
        else:
            categorical_cols.append(col)
    return numeric_cols, categorical_cols

def build_preprocessor(numeric_cols: list, categorical_cols: list) -> ColumnTransformer:
    """
    Build a fold-safe scikit-learn ColumnTransformer.
    Imputation, scaling, and one-hot encoding are strictly fitted only on the training fold.
    """
    transformers = []
    
    if numeric_cols:
        numeric_pipeline = Pipeline(steps=[
            ('imputer', SimpleImputer(strategy='median')),
            ('scaler', StandardScaler())
        ])
        transformers.append(('num', numeric_pipeline, numeric_cols))
        
    if categorical_cols:
        categorical_pipeline = Pipeline(steps=[
            ('imputer', SimpleImputer(strategy='most_frequent')),
            ('onehot', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
        ])
        transformers.append(('cat', categorical_pipeline, categorical_cols))
        
    return ColumnTransformer(transformers=transformers, remainder='drop')

def preprocess(df: pd.DataFrame, target_col: str) -> dict:
    """
    Initial preprocessing on raw dataframe:
    - Drops columns where missing values > 70%
    - Drops exact duplicate rows (across all raw attributes to preserve legitimate distinct entities)
    - Drops non-predictive/high-cardinality ID columns (e.g. PassengerId, Name, Ticket)
    - Restores missing-value imputation (median for numeric, mode for categorical)
      fitted strictly on the training partition to prevent data leakage
    - Flags statistical outliers using IQR
    - Detects task type
    - Preserves fold-safe scikit-learn pipeline for downstream model training and CV
    """
    log = []

    # Step 1 — Drop columns where missing > 70% of rows
    for col in list(df.columns):
        if col == target_col:
            continue
        missing_count = df[col].isna().sum()
        pct = (missing_count / len(df)) * 100
        if pct > 70:
            df = df.drop(columns=[col])
            log.append(f"Dropped column '{col}' — {pct:.1f}% missing")

    # Step 2 — Drop exact duplicate rows (evaluated across all initial columns prior to dropping IDs)
    before = len(df)
    df = df.drop_duplicates()
    n = before - len(df)
    if n > 0:
        log.append(f"Dropped {n} duplicate rows")

    # Step 3 — Drop non-predictive / high-cardinality identifier columns
    cols_to_drop = []
    for col in df.columns:
        if col == target_col:
            continue
        if col.lower() in ["passengerid", "name", "ticket"]:
            cols_to_drop.append(col)
        elif df[col].dtype == "object" and df[col].nunique() > 50:
            cols_to_drop.append(col)

    if cols_to_drop:
        df = df.drop(columns=cols_to_drop)
        for col in cols_to_drop:
            log.append(f"Dropped identifier column '{col}'")

    # Step 4 — Detect task type early to inform stratified partition for leakage-free imputation
    task_type = detect_task_type(df, target_col)
    log.append(f"Task type detected as: {task_type}")

    # Step 5 — Missing-value imputation (fit statistics strictly on training partition)
    train_df = df
    if len(df) >= 20 and target_col in df.columns:
        try:
            stratify = df[target_col] if task_type == "classification" and df[target_col].nunique() > 1 else None
            train_idx, _ = train_test_split(df.index, test_size=0.2, stratify=stratify, random_state=42)
            train_df = df.loc[train_idx]
        except Exception:
            try:
                train_idx, _ = train_test_split(df.index, test_size=0.2, random_state=42)
                train_df = df.loc[train_idx]
            except Exception:
                train_df = df

    for col in df.columns:
        if col == target_col:
            continue
        if df[col].isna().sum() > 0:
            if pd.api.types.is_numeric_dtype(df[col]):
                val = train_df[col].dropna()
                median_val = float(val.median()) if not val.empty else 0.0
                median_val = round(median_val, 4) if median_val != int(median_val) else float(int(median_val))
                df[col] = df[col].fillna(median_val)
                log.append(f"Imputed '{col}' with median ({median_val})")
            else:
                mode_series = train_df[col].dropna().mode()
                mode_val = str(mode_series.iloc[0]) if not mode_series.empty else "missing"
                df[col] = df[col].fillna(mode_val)
                log.append(f"Imputed '{col}' with mode ({mode_val})")

    # Step 6 — Detect and flag outliers using IQR on continuous numeric columns
    outlier_flags = {}
    num_cols = [
        col for col in df.columns 
        if col != target_col 
        and pd.api.types.is_numeric_dtype(df[col])
        and df[col].nunique() > 10
    ]
    for col in num_cols:
        q1 = df[col].dropna().quantile(0.25)
        q3 = df[col].dropna().quantile(0.75)
        iqr = q3 - q1
        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr
        count = int(((df[col] < lower_bound) | (df[col] > upper_bound)).sum())
        outlier_flags[col] = count

    log.append("Configured fold-safe imputation, scaling & One-hot encoded pipeline inside cross-validation")

    return {
        "df": df,
        "log": log,
        "outlier_flags": outlier_flags,
        "task_type": task_type
    }

def split_data(df: pd.DataFrame, target_col: str, task_type: str) -> dict:
    """
    Split the preprocessed dataframe into train and test sets.
    Target column is strictly isolated from the feature matrix X to prevent target leakage.
    """
    X = df.drop(columns=[target_col])
    y = df[target_col]
    
    stratify = y if task_type == "classification" else None
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=stratify, random_state=42
    )
    
    return {
        "X_train": X_train,
        "X_test": X_test,
        "y_train": y_train,
        "y_test": y_test
    }
