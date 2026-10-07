# PHASE 7 — Testing, Deployment & Final Documentation

**Maps to proposal timeline:** December 2026–January 2027 (Testing & Debugging, Deployment & Reporting)
**Goal:** Prove the system is correct and stable, package it for reproducible deployment, and produce the final report, research paper content, and presentation.

---

## Step-by-step

### 7.1 Unit testing
```bash
pip install pytest
```
Cover, at minimum:
- `preprocess()` — missing value handling, duplicate removal, encoding (Phase 2).
- `detect_task_type()` — correct on edge cases (numeric column with 5 unique values).
- Metric calculation functions.
- `code_exporter.export_pipeline()` — output is syntactically valid Python (`ast.parse()` the generated string as a sanity check).

Frontend: Jest for component rendering (`npm test`) — at minimum confirm UploadPanel, Leaderboard, and XAIPanel render without crashing given mock data.

### 7.2 Integration testing
Use Postman (or `pytest` + `httpx`) to script the full pipeline as one test: upload → preprocess → train → tune → explain → export, asserting each step's output shape feeds correctly into the next. Run this against all 3 benchmark datasets — this is your strongest evidence of system correctness for the report.

### 7.3 UI testing
Manual pass on Chrome, Firefox, Edge:
- File upload (valid and invalid files).
- Slider responsiveness.
- Chart rendering on window resize.
- 3D landscape interaction (rotate/zoom doesn't break on any browser).

### 7.4 Performance testing
Log response time for each pipeline stage with a 10,000-row synthetic dataset (generate with `sklearn.datasets.make_classification`). Document results in a table for your report — this directly satisfies your Section 5.2 deliverable.

### 7.5 Overfitting check (final pass)
Run every model on every benchmark dataset one more time, confirm the >10% train/test gap warning fires correctly when you deliberately overfit a deep, unpruned decision tree — this proves the warning system actually works, not just that it exists in code.

### 7.6 Docker Compose — full stack
```yaml
version: "3.9"
services:
  backend:
    build: ./backend
    ports: ["8000:8000"]
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/glassbox
    depends_on: [db]
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=glassbox
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```
One command (`docker-compose up`) should now bring up the entire production-shaped stack, including PostgreSQL — this is what makes the "Testing" environment row in your deployment architecture table real rather than aspirational.

### 7.7 Cloud deployment (optional, per proposal)
If pursuing this: AWS EC2, Heroku, or Railway, with Nginx as reverse proxy in front of the frontend container. Budget 2-3 days buffer for this — cloud deployment issues (env vars, CORS, port binding) eat more time than expected and this is explicitly marked optional in your own plan, so don't let it threaten your January submission.

### 7.8 Report generator (Evaluation & Reporting module)
```python
# PDF: reportlab or weasyprint (HTML-to-PDF)
# Excel: openpyxl or pandas.ExcelWriter
```
Report contents: dataset summary, leaderboard table, winning model's metrics, SHAP summary plot (static image), LIME example, English-language summary paragraph (template-generated from the ranked feature importance list — e.g., "The model's predictions were most influenced by {top_feature} and {second_feature}").

### 7.9 Final documentation package
- Final FYP report (use this Phase structure as your implementation chapter outline).
- Research paper draft (your literature review section already has 6 sources — use the research-gap framing from Section 1.9 as your paper's contribution statement).
- Final presentation: lead the demo with the sliders (most visually convincing live), then SHAP/LIME (the actual thesis), then Eject to Production (the technical differentiator) — save the 3D landscape for last as the "wow" closer.

---

## Done When

- [ ] All unit and integration tests pass on all 3 benchmark datasets.
- [ ] Performance benchmarks documented for a 10,000-row dataset.
- [ ] `docker-compose up` brings up backend + frontend + PostgreSQL with zero manual configuration.
- [ ] PDF and Excel reports generate correctly and are self-contained (don't require the dashboard to be open to view).
- [ ] Final report, research paper draft, and presentation slides are complete and reference real test results, not placeholder numbers.
- [ ] Plagiarism and fair-play declaration content is consistent with actual original work produced.
