package com.benchform.assessment.scoring;

import java.util.Set;

/** Candidate evidence captured against one immutable question version. */
public record CandidateAnswer(String questionVersionId, Set<String> selectedOptions, String responseText) {
    public CandidateAnswer {
        if (questionVersionId == null || questionVersionId.isBlank()) {
            throw new IllegalArgumentException("Answer must identify the question version");
        }
        selectedOptions = selectedOptions == null ? Set.of() : Set.copyOf(selectedOptions);
        responseText = responseText == null ? "" : responseText;
    }
}
