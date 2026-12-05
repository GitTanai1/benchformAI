pipeline {
  agent any
  tools { jdk 'jdk21' }
  stages {
    stage('Backend verification') { steps { dir('backend') { bat 'mvn -B verify' } } }
    stage('Frontend verification') { steps { dir('frontend') { bat 'npm ci && npm run build && npm test' } } }
  }
  post { always { junit 'backend/target/surefire-reports/*.xml'; publishHTML(target: [reportDir: 'backend/target/site/jacoco', reportFiles: 'index.html', reportName: 'JaCoCo']) } }
}
