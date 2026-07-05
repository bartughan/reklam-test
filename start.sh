#!/bin/sh
(cd backend && ../.venv/bin/uvicorn api:app --reload) &
cd frontend && npm run dev
