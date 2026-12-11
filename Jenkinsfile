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

              echo "🔐 Loading environment variables..."
              source scripts/load-env.sh

              echo "🔐 Logging into Docker Hub..."
              echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin

              echo "🏗️ Building images..."
              docker compose \
                -f docker/docker-compose.ci.yml \
                build

              echo "📦 Pushing images..."
              docker compose \
                -f docker/docker-compose.ci.yml \
                push
            '
          '''
        }
      }
    }

    stage('Sync Infra Files') {
      steps {
        sh '''
          set -e
          mkdir -p ${RUNTIME_ROOT}

          cp docker/docker-compose.base.yml \
             docker/docker-compose.prod.yml \
             ${RUNTIME_ROOT}/
        '''
      }
    }

    stage('Deploy to Production') {
      steps {
        sh '''
          set -e

          docker pull mspkapps/cloudstorage-backend:${IMAGE_TAG}
          docker pull mspkapps/cloudstorage-frontend:${IMAGE_TAG}

          cd ${RUNTIME_ROOT}

          docker compose \
            -f docker-compose.base.yml \
            -f docker-compose.prod.yml \
            up -d
        '''
      }
    }
  }

  post {
    success {
      emailext(
        to: "ci@mspkapps.in",
        subject: "✅ ${env.APP} deployed to PRODUCTION (Build #${env.BUILD_NUMBER})",
        body: """
SUCCESS ✅

Application : ${env.APP}
Build Number: ${env.BUILD_NUMBER}
Image Tag   : ${env.IMAGE_TAG}
Branch      : main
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
