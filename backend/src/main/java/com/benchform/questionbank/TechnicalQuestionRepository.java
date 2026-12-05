package com.benchform.questionbank;
import com.guilherme.entrevistaia.entity.Company; import java.util.*; import org.springframework.data.domain.*; import org.springframework.data.jpa.repository.*;
public interface TechnicalQuestionRepository extends JpaRepository<TechnicalQuestion,UUID>{
 @Query("select q from TechnicalQuestion q where q.company=:company and (:archived=true or q.archived=false) and (:query='' or lower(q.title) like lower(concat('%',:query,'%')) or lower(q.skill) like lower(concat('%',:query,'%')))") Page<TechnicalQuestion> search(Company company,String query,boolean archived,Pageable page);
}
