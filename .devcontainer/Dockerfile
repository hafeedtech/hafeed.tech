# Optional dev environment. Nothing here is container-only: the same tools
# (Node, pnpm, git, committed) can be installed on the host instead.
FROM node:26-bookworm-slim

ARG PNPM_VERSION=12.18.0
ARG COMMITTED_VERSION=1.1.12
ARG COMMITTED_SHA256_AARCH64=2077f9fa0157f3e0bfa7273327aa26c793d05b16620e046e499a982dd6fd2e7c
ARG COMMITTED_SHA256_X86_64=9a860b0a557bc842df663ce923213ff36f077ae2783f8db3123738823279387f

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates curl git gnupg openssh-client procps sudo \
  && rm -rf /var/lib/apt/lists/* \
  && echo 'node ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/node

# committed lints commit messages from the commit-msg hook (see lefthook.yml).
RUN arch="$(uname -m)" \
  && case "$arch" in \
    aarch64) sha="$COMMITTED_SHA256_AARCH64" ;; \
    x86_64) sha="$COMMITTED_SHA256_X86_64" ;; \
    *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
  esac \
  && curl -fsSL -o /tmp/committed.tar.gz \
    "https://github.com/crate-ci/committed/releases/download/v${COMMITTED_VERSION}/committed-v${COMMITTED_VERSION}-${arch}-unknown-linux-musl.tar.gz" \
  && echo "${sha}  /tmp/committed.tar.gz" | sha256sum -c - \
  && tar -xzf /tmp/committed.tar.gz -C /usr/local/bin ./committed \
  && rm /tmp/committed.tar.gz

RUN npm install -g "pnpm@${PNPM_VERSION}" && npm cache clean --force

USER node
