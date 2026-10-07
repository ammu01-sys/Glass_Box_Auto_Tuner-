import io
import json
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter


def generate_excel_report(report_data: dict) -> bytes:
    wb = Workbook()

    # ── Shared styles ─────────────────────────────────────────
    default_font = Font(name="Calibri", size=11)
    header_font = Font(name="Calibri", bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="1e3a5f", end_color="1e3a5f", fill_type="solid")
    green_fill = PatternFill(start_color="d4edda", end_color="d4edda", fill_type="solid")
    yellow_fill = PatternFill(start_color="fff3cd", end_color="fff3cd", fill_type="solid")
    alt_fill = PatternFill(start_color="F9FAFB", end_color="F9FAFB", fill_type="solid")
    thin_border_bottom = Side(style="thin", color="CCCCCC")
    row_border_bottom = Side(style="thin", color="EEEEEE")

    def apply_default_font(ws):
        for row in ws.iter_rows():
            for cell in row:
                cell.font = default_font

    def apply_tab_color(ws, color):
        ws.sheet_properties.tabColor = color

    # ── Sheet 1: Summary ──────────────────────────────────────
    ws1 = wb.active
    ws1.title = "Summary"
    apply_tab_color(ws1, "1e3a5f")

    ws1.merge_cells("A1:B1")
    title_cell = ws1["A1"]
    title_cell.value = "Glass Box Auto-Tuner — Analysis Report"
    title_cell.font = Font(name="Calibri", bold=True, size=14, color="1e3a5f")
    title_cell.border = Border(bottom=Side(style="thin", color="CCCCCC"))

    summary_rows = [
        ("Generated:", report_data["generated_at"]),
        ("Dataset:", report_data["dataset_name"]),
        ("Task Type:", report_data["task_type"]),
        ("Target Column:", report_data["target_column"]),
        ("Original Shape:", f"{report_data['original_shape'][0]} rows x {report_data['original_shape'][1]} cols"),
        ("Cleaned Shape:", f"{report_data['cleaned_shape'][0]} rows x {report_data['cleaned_shape'][1]} cols"),
        ("Best Model:", report_data["best_model"]),
        ("Best Score:", report_data["best_score"]),
        ("Quality Score:", f"{report_data['quality_score']['score']}/100 ({report_data['quality_score']['label']})"),
    ]

    for i, (label, value) in enumerate(summary_rows, start=2):
        label_cell = ws1.cell(row=i, column=1, value=label)
        label_cell.font = Font(name="Calibri", bold=True, color="374151")
        label_cell.border = Border(bottom=Side(style="thin", color="EEEEEE"))
        value_cell = ws1.cell(row=i, column=2, value=str(value))
        value_cell.font = Font(name="Calibri", color="111827")
        value_cell.border = Border(bottom=Side(style="thin", color="EEEEEE"))

    ws1.column_dimensions["A"].width = 22
    ws1.column_dimensions["B"].width = 35
    apply_default_font(ws1)
    ws1.freeze_panes = "A2"

    # ── Sheet 2: Model Leaderboard ────────────────────────────
    ws2 = wb.create_sheet("Model Leaderboard")
    apply_tab_color(ws2, "10b981")
    headers2 = ["Rank", "Model Name", "CV Accuracy", "CV F1", "CV ROC-AUC", "Is Best"]
    left_align = Alignment(horizontal="left")
    center_align = Alignment(horizontal="center")

    for c, h in enumerate(headers2, 1):
        cell = ws2.cell(row=1, column=c, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = left_align if c == 1 else center_align

    for i, entry in enumerate(report_data["leaderboard"], start=2):
        ws2.cell(row=i, column=1, value=entry.get("rank", i - 1)).alignment = left_align
        ws2.cell(row=i, column=2, value=entry.get("model_name", "")).alignment = center_align
        ws2.cell(row=i, column=3, value=entry.get("cv_accuracy", 0)).alignment = center_align
        ws2.cell(row=i, column=4, value=entry.get("cv_f1", 0)).alignment = center_align
        ws2.cell(row=i, column=5, value=entry.get("cv_roc_auc", 0)).alignment = center_align
        ws2.cell(row=i, column=6, value="Yes" if entry.get("is_best") else "").alignment = center_align

        if entry.get("is_best"):
            for c in range(1, 7):
                ws2.cell(row=i, column=c).fill = green_fill
        elif (i - 2) % 2 == 0:
            for c in range(1, 7):
                ws2.cell(row=i, column=c).fill = alt_fill

    apply_default_font(ws2)
    ws2.freeze_panes = "A2"
    for col in ws2.columns:
        max_length = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            if cell.value:
                max_length = max(max_length, len(str(cell.value)))
        ws2.column_dimensions[col_letter].width = max(max_length + 4, 15)

    # ── Sheet 3: Feature Importance (SHAP) ────────────────────
    ws3 = wb.create_sheet("Feature Importance (SHAP)")
    apply_tab_color(ws3, "f59e0b")
    headers3 = ["Rank", "Feature", "SHAP Importance"]

    for c, h in enumerate(headers3, 1):
        cell = ws3.cell(row=1, column=c, value=h)
        cell.font = header_font
        cell.fill = header_fill
        if c == 1:
            cell.alignment = left_align
        elif c == 2:
            cell.alignment = left_align
        else:
            cell.alignment = center_align

    for i, entry in enumerate(report_data.get("shap_feature_importance", []), start=2):
        row_idx = i - 2
        ws3.cell(row=i, column=1, value=i - 1).alignment = left_align
        ws3.cell(row=i, column=2, value=entry.get("feature", "")).alignment = left_align
        ws3.cell(row=i, column=3, value=entry.get("importance", 0)).alignment = center_align

        if i - 1 <= 3:
            for c in range(1, 4):
                ws3.cell(row=i, column=c).fill = yellow_fill
        elif row_idx % 2 == 0:
            for c in range(1, 4):
                ws3.cell(row=i, column=c).fill = alt_fill

    apply_default_font(ws3)
    ws3.freeze_panes = "A2"
    for col in ws3.columns:
        max_length = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            if cell.value:
                max_length = max(max_length, len(str(cell.value)))
        ws3.column_dimensions[col_letter].width = max(max_length + 4, 15)

    # ── Sheet 4: Preprocessing Log ────────────────────────────
    ws4 = wb.create_sheet("Preprocessing Log")
    apply_tab_color(ws4, "6366f1")
    headers4 = ["Step", "Action"]

    for c, h in enumerate(headers4, 1):
        cell = ws4.cell(row=1, column=c, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = left_align

    for i, step in enumerate(report_data.get("preprocessing_log", []), start=2):
        row_idx = i - 2
        ws4.cell(row=i, column=1, value=i - 1).alignment = left_align
        ws4.cell(row=i, column=2, value=step).alignment = left_align

        if row_idx % 2 == 0:
            for c in range(1, 3):
                ws4.cell(row=i, column=c).fill = alt_fill

    ws4.column_dimensions["A"].width = 10
    ws4.column_dimensions["B"].width = 55
    apply_default_font(ws4)
    ws4.freeze_panes = "A2"

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output.read()


def generate_text_summary(report_data: dict) -> str:
    rows_o, cols_o = report_data["original_shape"]
    rows_c, cols_c = report_data["cleaned_shape"]
    quality = report_data["quality_score"]
    leaderboard = report_data["leaderboard"]
    shap = report_data.get("shap_feature_importance", [])
    log = report_data.get("preprocessing_log", [])

    leaderboard_lines = []
    for entry in leaderboard:
        score = entry.get("cv_accuracy") or entry.get("cv_f1") or 0
        leaderboard_lines.append(
            f"  {entry.get('rank', '?')}. {entry.get('model_name', '?')} — {score:.4f}"
        )

    log_lines = []
    for i, step in enumerate(log, 1):
        log_lines.append(f"  {i}. {step}")

    shap_lines = []
    for i, entry in enumerate(shap[:5], 1):
        shap_lines.append(
            f"  {i}. {entry.get('feature', '?')}: {entry.get('importance', 0):.4f}"
        )

    text = f"""=================================================
GLASS BOX AUTO-TUNER — ANALYSIS REPORT
Generated: {report_data['generated_at']}
=================================================

DATASET OVERVIEW
Dataset: {report_data['dataset_name']}
Task Type: {report_data['task_type']}
Target Column: {report_data['target_column']}
Original Shape: {rows_o} rows x {cols_o} columns
Cleaned Shape: {rows_c} rows x {cols_c} columns
Quality Score: {quality['score']}/100 ({quality['label']})

PREPROCESSING STEPS
{chr(10).join(log_lines)}

MODEL LEADERBOARD
{chr(10).join(leaderboard_lines)}

BEST MODEL: {report_data['best_model']}
Best CV Score: {report_data['best_score']}

TOP 5 IMPORTANT FEATURES (SHAP)
{chr(10).join(shap_lines)}

=================================================
Generated by Glass Box Auto-Tuner & EDA Engine
University of South Asia — FYP 2026-2027
================================================="""

    return text
