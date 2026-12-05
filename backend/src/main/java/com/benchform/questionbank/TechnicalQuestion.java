package com.benchform.questionbank;
import com.guilherme.entrevistaia.entity.Company; import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.*;
@Entity @Table(name="technical_questions") public class TechnicalQuestion {
 @Id @GeneratedValue(strategy=GenerationType.UUID) UUID id; @ManyToOne(optional=false) @JoinColumn(name="company_id") Company company;
 @Column(nullable=false) String title; @Column(nullable=false) String skill; @Enumerated(EnumType.STRING) @Column(nullable=false) Difficulty difficulty;
 boolean archived; @Version long version; @Column(name="created_at") OffsetDateTime createdAt; @Column(name="updated_at") OffsetDateTime updatedAt;
 @OneToMany(mappedBy="question",cascade=CascadeType.ALL,orphanRemoval=true) @OrderBy("versionNumber desc") List<TechnicalQuestionVersion> versions=new ArrayList<>();
 @PrePersist void create(){createdAt=updatedAt=OffsetDateTime.now();} @PreUpdate void update(){updatedAt=OffsetDateTime.now();}
 public UUID getId(){return id;} public Company getCompany(){return company;} public void setCompany(Company c){company=c;} public String getTitle(){return title;} public void setTitle(String s){title=s;} public String getSkill(){return skill;} public void setSkill(String s){skill=s;} public Difficulty getDifficulty(){return difficulty;} public void setDifficulty(Difficulty d){difficulty=d;} public boolean isArchived(){return archived;} public void setArchived(boolean b){archived=b;} public List<TechnicalQuestionVersion> getVersions(){return versions;}
}
