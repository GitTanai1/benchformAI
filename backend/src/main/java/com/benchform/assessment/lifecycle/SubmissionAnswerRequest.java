package com.benchform.assessment.lifecycle;
import jakarta.validation.constraints.Size;
import java.util.List;
public record SubmissionAnswerRequest(List<@Size(max=200) String> selectedOptions, @Size(max=20000) String responseText, @Size(max=100000) String codeAnswer) { }
