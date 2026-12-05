package com.benchform.questionbank;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface TechnicalQuestionVersionRepository extends JpaRepository<TechnicalQuestionVersion, UUID> { }
