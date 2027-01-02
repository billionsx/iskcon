gh api 'repos/billionsx/iskcon/actions/runs?branch=main&per_page=10' --jq '.workflow_runs[]|select(.name|startswith("Deploy"))|[.id,.head_sha[:8],.status,.conclusion,.created_at]|@tsv' | head -3
