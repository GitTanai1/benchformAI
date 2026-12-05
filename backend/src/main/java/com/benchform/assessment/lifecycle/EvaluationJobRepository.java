package com.benchform.assessment.lifecycle;
import java.time.OffsetDateTime;
import java.util.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface EvaluationJobRepository extends JpaRepository<EvaluationJob, UUID> {
 Optional<EvaluationJob> findBySubmissionId(UUID submissionId);
 @Lock(LockModeType.PESSIMISTIC_WRITE)
 @Query("select j from EvaluationJob j where j.status = com.benchform.assessment.lifecycle.EvaluationJobStatus.PENDING or (j.status = com.benchform.assessment.lifecycle.EvaluationJobStatus.RUNNING and j.leaseUntil < :now) order by j.createdAt")
 List<EvaluationJob> lockNextReady(@Param("now") OffsetDateTime now, Pageable page);
}
