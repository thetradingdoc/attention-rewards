FROM python:3.12-slim
WORKDIR /app
COPY backend /app/backend
RUN useradd --system --uid 10001 app && mkdir /data && chown app /data
USER app
ENV DEMO_DB=/data/attention-demo.sqlite PORT=8765
EXPOSE 8765
CMD ["python","-m","backend.service"]
