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
    - Drops non-predictive/high-cardinality ID columns (e.g. PassengerId, Name, Ticket)
    - Drops exact duplicate rows
    - Flags statistical outliers using IQR
    - Detects task type
    Note: Missing value imputation and one-hot encoding are intentionally delegated to
    the fold-safe sklearn Pipeline to prevent cross-validation data leakage.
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

    # Step 2 — Drop exact duplicate rows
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

    # Step 4 — Detect and flag outliers using IQR on continuous numeric columns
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

    # Step 5 — Detect task type
    task_type = detect_task_type(df, target_col)
    log.append(f"Task type detected as: {task_type}")
    log.append("Configured fold-safe imputation, scaling & categorical encoders inside cross-validation pipeline")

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
