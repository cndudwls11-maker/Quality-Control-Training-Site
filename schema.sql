-- 품질 업무 체험 사이트 D1 스키마 (교육용, 가상 데이터)
-- 익명 학습자 ID(learner_id)는 브라우저가 생성한 무작위 값이며 개인정보를 저장하지 않습니다.

CREATE TABLE IF NOT EXISTS learners (
  id          TEXT PRIMARY KEY,
  nickname    TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 미션 실행 기록: 미션 6(iqc), 7(process), 8(oqc)
CREATE TABLE IF NOT EXISTS mission_runs (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  learner_id   TEXT NOT NULL REFERENCES learners(id),
  mission      TEXT NOT NULL CHECK (mission IN ('iqc', 'process', 'oqc')),
  seed         INTEGER NOT NULL,
  score        INTEGER NOT NULL,
  max_score    INTEGER NOT NULL,
  risks        TEXT,            -- 유출 위험 요인 JSON 배열
  leak         INTEGER NOT NULL DEFAULT 0,
  detail       TEXT,            -- 단계별 점수 JSON
  completed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_runs_learner ON mission_runs(learner_id, mission);
CREATE INDEX IF NOT EXISTS idx_runs_mission ON mission_runs(mission, completed_at);
