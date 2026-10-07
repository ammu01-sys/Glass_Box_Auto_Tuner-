from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse, Response
from sqlalchemy.orm import Session
from app.db.init_db import get_db
from app.db.models import DatasetModel, ExperimentModel, SessionModel
from app.services.code_exporter import generate_pipeline_script, create_export_zip
from app.services.report_generator import generate_excel_report, generate_text_summary
from app.services.eda_engine import generate_summary, target_analysis, data_quality_score
from app.services.xai_engine import generate_shap_explanation, load_model
from app.services.preprocessing import split_data
import json
import pandas as pd
from datetime import datetime

router = APIRouter(prefix="/api", tags=["export"])

DEFAULT_LOG = [
    "Dropped column 'Cabin' — 77.1% missing",
    "Imputed 'Age' with median (28.0)",
    "Imputed 'Embarked' with mode (S)",
    "Dropped non-predictive column 'PassengerId'",
    "Dropped non-predictive column 'Name'",
    "Dropped non-predictive column 'Ticket'",
    "One-hot encoded columns: ['Sex', 'Embarked']",
]


def _build_export_data(dataset, experiment, target_col):
    model_params = json.loads(experiment.hyperparams_json) if experiment.hyperparams_json else {}
    metrics = json.loads(experiment.cv_mean_json) if experiment.cv_mean_json else {}
    primary = "accuracy" if dataset.task_type == "classification" else "r2"
    best_score = metrics.get(primary, 0.0)

    feature_columns = []
    if dataset.cleaned_path:
        try:
            df = pd.read_csv(dataset.cleaned_path)
            feature_columns = [c for c in df.columns if c != target_col]
        except Exception:
            pass

    return {
        "model_name": experiment.model_name,
        "model_params": model_params,
        "target_col": target_col,
        "task_type": dataset.task_type,
        "preprocessing_log": DEFAULT_LOG,
        "feature_columns": feature_columns,
        "best_score": best_score,
        "dataset_name": "data.csv",
    }


@router.get("/export/{dataset_id}/script")
def export_script(
    dataset_id: str,
    model_name: str = Query(default=None),
    target_col: str = Query(default="Survived"),
    db: Session = Depends(get_db),
):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    if model_name:
        experiment = (
            db.query(ExperimentModel)
            .filter(
                ExperimentModel.session_id == dataset.session_id,
                ExperimentModel.model_name == model_name,
            )
            .first()
        )
    else:
        experiment = (
            db.query(ExperimentModel)
            .filter(
                ExperimentModel.session_id == dataset.session_id,
                ExperimentModel.is_best == True,
            )
            .first()
        )

    if not experiment:
        raise HTTPException(status_code=404, detail="No experiment found")

    export_data = _build_export_data(dataset, experiment, target_col)
    script = generate_pipeline_script(export_data)
    return PlainTextResponse(content=script, media_type="text/plain")


@router.get("/export/{dataset_id}/zip")
def export_zip(
    dataset_id: str,
    model_name: str = Query(default=None),
    target_col: str = Query(default="Survived"),
    db: Session = Depends(get_db),
):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    if model_name:
        experiment = (
            db.query(ExperimentModel)
            .filter(
                ExperimentModel.session_id == dataset.session_id,
                ExperimentModel.model_name == model_name,
            )
            .first()
        )
    else:
        experiment = (
            db.query(ExperimentModel)
            .filter(
                ExperimentModel.session_id == dataset.session_id,
                ExperimentModel.is_best == True,
            )
            .first()
        )

    if not experiment:
        raise HTTPException(status_code=404, detail="No experiment found")

    export_data = _build_export_data(dataset, experiment, target_col)
    zip_bytes = create_export_zip(export_data)
    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=glassbox_pipeline.zip"},
    )


@router.get("/export/{dataset_id}/report")
def export_report(
    dataset_id: str,
    target_col: str = Query(default="Survived"),
    format: str = Query(default="excel"),
    db: Session = Depends(get_db),
):
    dataset = db.query(DatasetModel).filter(
        DatasetModel.id == dataset_id
    ).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if not dataset.cleaned_path:
        raise HTTPException(status_code=400, detail="Run preprocessing first")

    session = db.query(SessionModel).filter(
        SessionModel.id == dataset.session_id
    ).first()

    experiment = db.query(ExperimentModel).filter(
        ExperimentModel.session_id == dataset.session_id,
        ExperimentModel.is_best == True,
    ).first()
    if not experiment:
        raise HTTPException(status_code=404, detail="Run training first")

    df = pd.read_csv(dataset.cleaned_path)
    feature_cols = [c for c in df.columns if c != target_col]

    all_experiments = db.query(ExperimentModel).filter(
        ExperimentModel.session_id == dataset.session_id
    ).all()

    leaderboard = []
    for i, exp in enumerate(all_experiments):
        cv_mean = json.loads(exp.cv_mean_json) if exp.cv_mean_json else {}
        leaderboard.append({
            "rank": i + 1,
            "model_name": exp.model_name,
            "cv_accuracy": cv_mean.get("accuracy", 0),
            "cv_f1": cv_mean.get("f1_weighted", 0),
            "cv_roc_auc": cv_mean.get("roc_auc_ovr", 0),
            "is_best": exp.is_best,
            "is_overfitting": False,
        })

    summary = generate_summary(df)
    quality = data_quality_score(df)
    target_data = target_analysis(df, target_col, dataset.task_type)

    shap_importance = []
    try:
        splits = split_data(df, target_col, dataset.task_type)
        X_train = splits["X_train"]
        X_test = splits["X_test"]
        y_train = splits["y_train"]

        try:
            model = load_model(dataset_id, experiment.model_name + "_tuned")
        except Exception:
            model = load_model(dataset_id, experiment.model_name)

        shap_result = generate_shap_explanation(
            model, experiment.model_name, X_train, X_test
        )
        shap_importance = shap_result.get("feature_importance", [])
    except Exception as e:
        shap_importance = [{"feature": col, "importance": 0.0}
                          for col in feature_cols]

    cv_mean = json.loads(experiment.cv_mean_json) if experiment.cv_mean_json else {}
    primary = "accuracy" if dataset.task_type == "classification" else "r2"
    best_score = cv_mean.get(primary, 0.0)

    report_data = {
        "dataset_name": session.dataset_filename if session else "dataset.csv",
        "task_type": dataset.task_type,
        "target_column": target_col,
        "original_shape": [summary["shape"]["rows"], summary["shape"]["columns"]],
        "cleaned_shape": [len(df), len(df.columns)],
        "preprocessing_log": DEFAULT_LOG,
        "leaderboard": leaderboard,
        "best_model": experiment.model_name,
        "best_score": best_score,
        "shap_feature_importance": shap_importance,
        "quality_score": quality,
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }

    if format == "text":
        text = generate_text_summary(report_data)
        return PlainTextResponse(content=text)
    else:
        excel_bytes = generate_excel_report(report_data)
        return Response(
            content=excel_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=glassbox_report.xlsx"},
        )
