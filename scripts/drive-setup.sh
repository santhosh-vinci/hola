#!/usr/bin/env bash
# Run once in Google Cloud Shell, with your project selected. Lets this repository, and no other,
# sign in as a service account that has no access to anything until you share a folder with it.
set -euo pipefail
REPO_ID=1508728026 # santhosh-vinci/hola. The number stays the same if the repository is renamed.
P=${1:-$(gcloud config get-value project 2>/dev/null)}
[ -n "$P" ] || { echo "Select a project first: gcloud config set project YOUR_PROJECT_ID"; exit 1; }
SA="hola-gallery@$P.iam.gserviceaccount.com"
echo "Setting up in project $P…"
gcloud services enable drive.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project "$P"
gcloud iam service-accounts describe "$SA" --project "$P" >/dev/null 2>&1 ||
  { gcloud iam service-accounts create hola-gallery --display-name "Hola gallery" --project "$P"; sleep 10; }
gcloud iam workload-identity-pools describe github --location global --project "$P" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --location global --display-name GitHub --project "$P"
gcloud iam workload-identity-pools providers describe hola --workload-identity-pool github --location global --project "$P" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc hola --workload-identity-pool github --location global --project "$P" \
    --issuer-uri https://token.actions.githubusercontent.com \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition "assertion.repository_id == '$REPO_ID'"
N=$(gcloud projects describe "$P" --format 'value(projectNumber)')
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$P" --role roles/iam.workloadIdentityUser --condition None \
  --member "principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID" >/dev/null
printf '\n1. Share the Drive folder, as Viewer, with:\n%s\n\n2. Save this whole line as the GitHub secret GDRIVE_LOGIN:\n%s\n' \
  "$SA" "projects/$N/locations/global/workloadIdentityPools/github/providers/hola $SA"
