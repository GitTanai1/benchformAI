package com.guilherme.entrevistaia;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

// PONTO DE ENTRADA da aplicação — é a classe que você roda (mvn spring-boot:run
// ou o main() direto). @SpringBootApplication é uma anotação "combo" que liga:
// - detecção automática de todos os @Component/@Service/@Repository/@RestController
//   dentro deste pacote e subpacotes (com.guilherme.entrevistaia.*);
// - auto-configuração do Spring Boot (Tomcat embutido, JPA, Security, etc.,
//   configurados a partir do que está no pom.xml e no application.yml).
//
// SUGESTÃO DE LEITURA: comece por aqui, depois siga a ordem descrita na
// resposta do chat (security -> controller -> service -> ai).
//
// UserDetailsServiceAutoConfiguration é excluída de propósito: a autenticação
// é 100% via JWT (ver SecurityConfig + JwtAuthenticationFilter), não há
// formLogin nem httpBasic. Sem essa exclusão, o Spring Boot cria um usuário
// "user" em memória e loga "Using generated security password: ..." a cada
// boot — senha que nunca é usada, só polui o log.
@SpringBootApplication(
    scanBasePackages = {"com.guilherme.entrevistaia", "com.benchform"},
    exclude = UserDetailsServiceAutoConfiguration.class
)
@EntityScan(basePackages = {"com.guilherme.entrevistaia.entity", "com.benchform"})
@EnableJpaRepositories(basePackages = {"com.guilherme.entrevistaia.repository", "com.benchform"})
public class EntrevistaIaApplication {
    public static void main(String[] args) {
        SpringApplication.run(EntrevistaIaApplication.class, args);
    }
}

