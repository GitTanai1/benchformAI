package com.benchform.assessment.lifecycle;

import java.util.concurrent.Executor;
import org.springframework.context.annotation.*;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration @EnableScheduling
public class EvaluationWorkerConfig {
 @Bean("benchformEvaluationExecutor") Executor benchformEvaluationExecutor(){var executor=new ThreadPoolTaskExecutor();executor.setCorePoolSize(1);executor.setMaxPoolSize(2);executor.setQueueCapacity(20);executor.setThreadNamePrefix("benchform-evaluation-");executor.setWaitForTasksToCompleteOnShutdown(true);executor.initialize();return executor;}
}
