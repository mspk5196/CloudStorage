pipeline {
  agent any
  options { timestamps() }

  environment {
    APP = "cloudstorage"
    RUNTIME_ROOT = "/opt/runtime/cloudstorage"
    EMAIL = "ci@mspkapps.in"
  }

  stages {

    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Set Version') {
      steps {
        script {
          def tag = sh(script: 'git describe --tags --exact-match 2>/dev/null || true', returnStdout: true).trim()
          if (!tag) {
            error('No Git tag found on this commit. Tag the commit (e.g. git tag v1.0.0 && git push origin v1.0.0) before triggering a build.')
          }
          env.IMAGE_TAG = tag
          echo "Image tag: ${tag}"
        }
      }
    }

    stage('Merge deploy → main') {
      steps {
        withCredentials([usernamePassword(
          credentialsId: 'github-ci-token',
          usernameVariable: 'GIT_USER',
          passwordVariable: 'GIT_TOKEN'
        )]) {
          sh '''
            set -e
            git config user.name "Jenkins CI"
            git config user.email "ci@mspkapps.in"

            git remote set-url origin https://${GIT_USER}:${GIT_TOKEN}@github.com/MSPK-APPS/MyStor.git

            git fetch origin \
              +refs/heads/main:refs/remotes/origin/main \
              +refs/heads/deploy:refs/remotes/origin/deploy

            git checkout -B main origin/main
            git merge origin/deploy --no-ff -m "ci: promote deploy → prod"
            git push origin main
          '''
        }
      }
    }

    stage('Build & Push Images') {
      steps {
        withCredentials([usernamePassword(
          credentialsId: 'dockerhub-creds',
          usernameVariable: 'DOCKER_USER',
          passwordVariable: 'DOCKER_PASS'
        )]) {
          sh '''
            bash -lc '
              set -e
              export PATH="/opt/bin:$PATH"

              echo "🔐 Loading environment variables..."
              source scripts/load-env.sh

              echo "🔐 Configuring Docker Hub auth for BuildKit..."
              mkdir -p ~/.docker
              AUTH_B64=$(printf "%s:%s" "$DOCKER_USER" "$DOCKER_PASS" | base64 -w0)
              printf "{\"auths\":{\"https://index.docker.io/v1/\":{\"auth\":\"%s\"}}}" "$AUTH_B64" > ~/.docker/config.json

              echo "🏗️ Building & pushing mspkapps/cloudstorage-backend:${IMAGE_TAG}..."
              buildctl build \
                --frontend dockerfile.v0 \
                --local context="WebBackend" \
                --local dockerfile="WebBackend" \
                --output type=image,name="docker.io/mspkapps/cloudstorage-backend:${IMAGE_TAG}",push=true

              echo "🏗️ Building & pushing mspkapps/cloudstorage-frontend:${IMAGE_TAG}..."
              buildctl build \
                --frontend dockerfile.v0 \
                --local context="CloudStorageWeb" \
                --local dockerfile="CloudStorageWeb" \
                --opt "build-arg:VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID:-988458222119-2hoh20jdck2jqaos0s5o4kjvccqfqqnf.apps.googleusercontent.com}" \
                --opt "build-arg:VITE_API_BASE_URL=${VITE_API_BASE_URL:-https://mystor-api.mspkapps.in/api}" \
                --output type=image,name="docker.io/mspkapps/cloudstorage-frontend:${IMAGE_TAG}",push=true
            '
          '''
        }
      }
    }
  }

  post {
    success {
      emailext(
        to: "ci@mspkapps.in",
        subject: "✅ ${env.APP} merged deploy → main & pushed ${env.IMAGE_TAG} (Build #${env.BUILD_NUMBER})",
        body: """
SUCCESS ✅

Application : ${env.APP}
Build Number: ${env.BUILD_NUMBER}
Image Tag   : ${env.IMAGE_TAG}
Branch      : deploy → main (Images pushed to Docker Hub; ready for Argo CD sync)
""",
        attachLog: true,
        compressLog: true
      )
    }

    failure {
      emailext(
        to: "ci@mspkapps.in",
        subject: "❌ ${env.APP ?: 'cloudstorage'} CI FAILED (Build #${env.BUILD_NUMBER})",
        body: """
FAILURE ❌

Application : ${env.APP ?: 'cloudstorage'}
Build Number: ${env.BUILD_NUMBER}
Branch      : deploy → main

❌ Production was NOT touched.
""",
        attachLog: true,
        compressLog: true
      )
    }
  }
}
