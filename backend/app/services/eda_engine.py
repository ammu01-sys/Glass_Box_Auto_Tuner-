import pandas as pd
import numpy as np

def round_val(v):
    if v is None or pd.isna(v):
        return None
    return round(float(v), 4)

def detect_task_type(df: pd.DataFrame, target_col: str) -> str:
    """
    Helper to detect task type.
    """
    if df[target_col].dtype == "object" or df[target_col].nunique() <= 20:
        return "classification"
    return "regression"

def generate_summary(df: pd.DataFrame) -> dict:
    """
    Generate summary statistics of numeric and categorical columns.
    """
    shape = {"rows": len(df), "columns": len(df.columns)}
    
    # Determine numeric vs categorical columns
    numeric_cols = []
    categorical_cols = []
    
    for col in df.columns:
        unique_vals = df[col].dropna().unique()
        is_binary = len(unique_vals) == 2 and set(unique_vals).issubset({0, 1, 0.0, 1.0, True, False})
        
        if is_binary or not pd.api.types.is_numeric_dtype(df[col]):
            categorical_cols.append(col)
        else:
            numeric_cols.append(col)
            
    numeric_summary = {}
    for col in numeric_cols:
        mean_val = df[col].mean()
        med_val = df[col].median()
        std_val = df[col].std()
        min_val = df[col].min()
        max_val = df[col].max()
        q25_val = df[col].quantile(0.25)
        q75_val = df[col].quantile(0.75)
        
        numeric_summary[col] = {
            "mean": round_val(mean_val),
            "median": round_val(med_val),
            "std": round_val(std_val) if not pd.isna(std_val) else 0.0,
            "min": round_val(min_val),
            "max": round_val(max_val),
            "q25": round_val(q25_val),
            "q75": round_val(q75_val)
        }
        
    categorical_summary = {}
    for col in categorical_cols:
        counts = df[col].value_counts().head(10).to_dict()
        categorical_summary[col] = {str(k): int(v) for k, v in counts.items()}
        
    missing_pct = {
        col: round_val(df[col].isna().mean() * 100) 
        for col in df.columns 
        if df[col].isna().sum() > 0
    }
    dtypes = {col: str(df[col].dtype) for col in df.columns}
    
    return {
        "shape": shape,
        "numeric_summary": numeric_summary,
        "categorical_summary": categorical_summary,
        "missing_pct": missing_pct,
        "dtypes": dtypes
    }

def correlation_matrix(df: pd.DataFrame) -> dict:
    """
    Generate the correlation matrix for all numeric columns.
    """
    numeric_df = df.select_dtypes(include=[np.number])
    columns = list(numeric_df.columns)
    
    if len(columns) == 0:
        return {"columns": [], "matrix": []}
        
    corr = numeric_df.corr().round(4).fillna(0.0)
    matrix = corr.values.tolist()
    
    return {
        "columns": columns,
        "matrix": matrix
    }

def distribution_data(df: pd.DataFrame, bins: int = 20) -> dict:
    """
    Compute bin counts and edges for numeric columns, and value counts for categorical/binary.
    """
    result = {}
    for col in df.columns:
        unique_vals = df[col].dropna().unique()
        is_binary = len(unique_vals) == 2 and set(unique_vals).issubset({0, 1, 0.0, 1.0, True, False})
        
        if pd.api.types.is_numeric_dtype(df[col]) and df[col].nunique() > 10:
            counts, edges = np.histogram(df[col].dropna(), bins=bins)
            result[col] = {
                "counts": [int(c) for c in counts],
                "bin_edges": [round_val(e) for e in edges],
                "type": "numeric"
            }
        elif is_binary:
            counts = df[col].value_counts().to_dict()
            counts_str = {str(k): int(v) for k, v in counts.items()}
            result[col] = {
                "counts": counts_str,
                "type": "binary"
            }
        else:
            counts = df[col].value_counts().head(10).to_dict()
            counts_str = {str(k): int(v) for k, v in counts.items()}
            result[col] = {
                "counts": counts_str,
                "type": "categorical"
            }
    return result

def target_analysis(df: pd.DataFrame, target_col: str, task_type: str) -> dict:
    """
    Analyze the distribution and statistics of the target variable.
    """
    if task_type == "classification":
        counts = df[target_col].value_counts().to_dict()
        class_dist = {str(k): int(v) for k, v in counts.items()}
        
        if len(counts) >= 2:
            majority_count = max(counts.values())
            minority_count = min(counts.values())
            ratio = majority_count / minority_count if minority_count > 0 else 1.0
        else:
            ratio = 1.0
            
        is_imbalanced = ratio > 1.5
        
        res = {
            "type": "classification",
            "class_distribution": class_dist,
            "class_balance_ratio": round_val(ratio),
            "is_imbalanced": is_imbalanced
        }
        
        if is_imbalanced:
            res["imbalance_warning"] = f"Class ratio {ratio:.1f}:1 exceeds recommended 1.5:1 threshold. Consider SMOTE or class weighting."
            
        return res
    else:
        mean_val = df[target_col].mean()
        med_val = df[target_col].median()
        std_val = df[target_col].std()
        min_val = df[target_col].min()
        max_val = df[target_col].max()
        skew_val = df[target_col].skew()
        
        return {
            "type": "regression",
            "mean": round_val(mean_val),
            "median": round_val(med_val),
            "std": round_val(std_val) if not pd.isna(std_val) else 0.0,
            "min": round_val(min_val),
            "max": round_val(max_val),
            "skewness": round_val(skew_val) if not pd.isna(skew_val) else 0.0
        }

def data_quality_score(df: pd.DataFrame) -> dict:
    """
    Evaluate dataset quality and output a score from 0 to 100 on the cleaned dataset.
    """
    total_cells = df.shape[0] * df.shape[1]
    missing_count = df.isna().sum().sum()
    missing_pct = (missing_count / total_cells * 100) if total_cells > 0 else 0
    missing_penalty = int(round(missing_pct))
    
    has_duplicates = df.duplicated().any()
    duplicate_penalty = 10 if has_duplicates else 0
    
    # Low variance columns check (95%+ of values are the same value)
    low_variance_cols_count = 0
    for col in df.columns:
        vc = df[col].value_counts(normalize=True)
        if not vc.empty and vc.iloc[0] >= 0.95:
            low_variance_cols_count += 1
            
    low_variance_penalty = low_variance_cols_count * 4
    
    score = 100 - missing_penalty - duplicate_penalty - low_variance_penalty
    score = max(0, min(100, int(round(score))))
    
    if score >= 90:
        label = "Excellent"
    elif score >= 75:
        label = "Good"
    elif score >= 60:
        label = "Fair"
    else:
        label = "Poor"
        
    # Details message
    details = "Dataset is clean."
    if low_variance_cols_count > 0:
        details = f"Dataset is clean. {low_variance_cols_count} low-variance columns detected."
        
    return {
        "score": score,
        "breakdown": {
            "missing_penalty": missing_penalty,
            "duplicate_penalty": duplicate_penalty,
            "low_variance_penalty": low_variance_penalty
        },
        "label": label,
        "details": details
    }
