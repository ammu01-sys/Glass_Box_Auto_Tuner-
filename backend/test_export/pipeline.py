# =============================================================
# Glass Box Auto-Tuner — Eject to Production
# Generated: 2026-07-13 03:14:08
# Dataset: data.csv
# Model: logistic_regression (classification)
# Best CV accuracy: 0.7949965527430316
# =============================================================
# WARNING: Validate this model on your own domain-specific data
# before deploying in critical applications (healthcare, finance).
# =============================================================

import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.linear_model import LogisticRegression

# ── 1. Load your data ────────────────────────────────────────
df = pd.read_csv("your_data.csv")  # Replace with your file path

# ── 2. Preprocessing (reproduced from your Glass Box session) ─
# Steps applied:

# Dropped column 'Cabin' — 77.1% missing

# Imputed 'Age' with median (28.0)

# Imputed 'Embarked' with mode (S)

# Dropped non-predictive column 'PassengerId'

# Dropped non-predictive column 'Name'

# Dropped non-predictive column 'Ticket'

# One-hot encoded columns: ['Sex', 'Embarked']


# Drop columns
columns_to_drop = ['Cabin', 'PassengerId', 'Name', 'Ticket']
df = df.drop(columns=[c for c in columns_to_drop if c in df.columns])

# Impute missing values

if "Age" in df.columns:
    df["Age"] = df["Age"].fillna(28.0)

if "Embarked" in df.columns:
    df["Embarked"] = df["Embarked"].fillna("S")


# One-hot encode categorical columns

df = pd.get_dummies(df, columns=['Sex', 'Embarked'], drop_first=True)


# ── 3. Prepare features and target ───────────────────────────
target_col = "Survived"
feature_cols = ['Pclass', 'Age', 'SibSp', 'Parch', 'Fare', 'Sex_male', 'Embarked_Q', 'Embarked_S']

# Keep only columns that exist after preprocessing
feature_cols = [c for c in feature_cols if c in df.columns]

X = df[feature_cols]
y = df[target_col]

# ── 4. Train/test split ───────────────────────────────────────

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)


# ── 5. Train model ────────────────────────────────────────────
model = LogisticRegression(


    C=0.1309930105133434,



    max_iter=222,


)
model.fit(X_train, y_train)

# ── 6. Evaluate ───────────────────────────────────────────────

from sklearn.metrics import accuracy_score, f1_score, classification_report
y_pred = model.predict(X_test)
print(f"Accuracy: {accuracy_score(y_test, y_pred):.4f}")
print(f"F1 Score: {f1_score(y_test, y_pred, average='weighted'):.4f}")
print(classification_report(y_test, y_pred))


# ── 7. Save model ─────────────────────────────────────────────
joblib.dump(model, "logistic_regression_model.pkl")
print("Model saved as logistic_regression_model.pkl")

# ── 8. Make predictions ───────────────────────────────────────
# Example: model.predict(new_data_df[feature_cols])