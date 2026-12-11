# ELlearn IELTS — Entity Relationship Diagram (ERD)

```mermaid
erDiagram
  User ||--o{ UserProgress : tracks
  User ||--o{ SrsCard : reviews
  User ||--o{ TestAttempt : takes
  User ||--o{ Comment : posts
  User ||--o{ SubscriptionOrder : places
  User ||--o{ UserPracticeAttempt : records

  Course ||--o{ Lesson : contains
  Lesson ||--o{ Vocabulary : teaches
  Lesson ||--o{ Grammar : explains
  Lesson ||--o{ Test : assesses
  Lesson ||--o{ UserProgress : tracked_by
  Lesson ||--o{ Comment : has

  Vocabulary ||--o{ SrsCard : scheduled_in
  Grammar ||--o{ GrammarExercise : drills
  Test ||--o{ Question : includes
  Test ||--o{ TestAttempt : graded_in

  ReadingPassage ||--o{ ReadingQuestion : asks
  TranslationSet ||--o{ TranslationItem : contains

  PhonicsSymbol {
    string symbol UK
    string category
    string vietnameseTrapVi
  }
  WordRoot {
    string root UK
    string origin
    string meaningVi
  }
  PhrasalVerb {
    string phrase UK
    string academicSynonym
    string level
  }
```
