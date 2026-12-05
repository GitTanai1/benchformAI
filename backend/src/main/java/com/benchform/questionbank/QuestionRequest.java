package com.benchform.questionbank;
import jakarta.validation.constraints.*; import java.util.*;
public record QuestionRequest(@NotBlank @Size(max=180) String title,@NotBlank @Size(max=100) String skill,@NotNull Difficulty difficulty,@NotNull QuestionType type,@NotBlank @Size(max=10000) String prompt,List<@Size(max=300) String> options,List<@Size(max=300) String> correctOptions){}
