package com.benchform.questionbank;
import java.util.*;
public record QuestionResponse(UUID id,String title,String skill,Difficulty difficulty,boolean archived,int version,QuestionType type,String prompt){ static QuestionResponse from(TechnicalQuestion q){var v=q.getVersions().getFirst();return new QuestionResponse(q.getId(),q.getTitle(),q.getSkill(),q.getDifficulty(),q.isArchived(),v.getVersionNumber(),v.getType(),v.getPrompt());}}
