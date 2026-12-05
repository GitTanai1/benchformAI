package com.benchform.assessment.lifecycle;
import jakarta.validation.constraints.*;
public record ReviewRequest(@NotBlank @Size(max=10000) String comments) { }
