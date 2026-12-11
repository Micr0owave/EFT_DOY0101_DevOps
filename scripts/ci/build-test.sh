#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

export MAVEN_OPTS="${MAVEN_OPTS:--Xmx512m}"

echo "==> Java"
java -version || true

echo "==> Maven tests + JaCoCo (aggregator pom.xml)"
mvn -B -ntp -f pom.xml org.jacoco:jacoco-maven-plugin:0.8.12:prepare-agent test org.jacoco:jacoco-maven-plugin:0.8.12:report

echo "==> Reports"
find . -path '*/target/surefire-reports/*.txt' -o -path '*/target/site/jacoco/jacoco.xml' | sort || true
