import { IeltsLevel } from '@prisma/client';

export type RoleplayCategory = 'free' | 'ielts' | 'academic' | 'workplace';

export interface RoleplaySuggestedReply {
  en: string;
  ipaHint?: string;
  vi: string;
}

export interface RoleplayScenarioOption {
  id: string;
  category: RoleplayCategory;
  categoryLabel: string;
  level: IeltsLevel;
  title: string;
  setting: string;
  roleAi: string;
  roleUser: string;
  missionVi: string;
  keyVocab: string[];
  opener: {
    enReply: string;
    viMeaning: string;
    coachingTip?: string;
    suggestedReplies: RoleplaySuggestedReply[];
  };
}

export const ROLEPLAY_SCENARIOS: RoleplayScenarioOption[] = [
  {
    id: 'free',
    category: 'free',
    categoryLabel: 'Coach Oliver 1–1 Song ngữ',
    level: IeltsLevel.FOUNDATION,
    title: 'Gia sư Coach Oliver 1–1 (Song ngữ Anh – Việt)',
    setting:
      'Phòng học Oxford thân thiện, trò chuyện tự nhiên & sửa phát âm/ngữ pháp trực tiếp',
    roleAi: 'Coach Oliver — Gia sư IELTS thân thiện, dí dỏm',
    roleUser: 'Học viên luyện phản xạ & chỉnh lỗi trực tiếp',
    missionVi:
      'Trò chuyện tự do bằng tiếng Anh (có thể hỏi thêm tiếng Việt), nhận góp ý Band score & mẹo phát âm ngay lập tức.',
    keyVocab: ['consistent', 'fluency', 'paraphrase', 'collocation'],
    opener: {
      enReply:
        'Hello there! I am Coach Oliver. Ready for a quick warm-up? Tell me what IELTS target band you are aiming for and what you did earlier today!',
      viMeaning:
        'Chào bạn! Mình là Coach Oliver. Sẵn sàng khởi động nhanh chưa? Kể cho mình nghe mục tiêu Band IELTS của bạn và hôm nay bạn đã làm gì nhé!',
      coachingTip:
        'Mẹo: Thử trả lời 2–3 câu theo công thức Answer + Reason + Example nhé!',
      suggestedReplies: [
        {
          en: 'I am aiming for Band 6.5 this year so I can apply for a master’s scholarship.',
          vi: 'Mình đặt mục tiêu Band 6.5 năm nay để nộp học bổng thạc sĩ.',
        },
        {
          en: 'Earlier today I reviewed twenty flashcards while commuting to university.',
          vi: 'Sáng nay mình đã ôn 20 thẻ flashcard trên đường đến trường.',
        },
      ],
    },
  },
  {
    id: 'ielts-part1-hometown',
    category: 'ielts',
    categoryLabel: 'Phòng thi IELTS Speaking',
    level: IeltsLevel.FOUNDATION,
    title: 'IELTS Speaking Part 1: Hometown & Daily Routine',
    setting: 'Phòng thi IELTS Speaking chính thức — 4 phút đầu làm quen',
    roleAi: 'Giám khảo IELTS (Anh-Anh chuẩn mực, lịch sự)',
    roleUser: 'Thí sinh IELTS Part 1',
    missionVi:
      'Trả lời 3–4 câu hỏi ngắn gọn 2–3 câu mỗi lượt, không trả lời cộc lốc Yes/No.',
    keyVocab: ['vibrant', 'coastal', 'affordable', 'commute'],
    opener: {
      enReply:
        'Good afternoon. Let us talk about your hometown. Where did you grow up, and what do you appreciate most about living there?',
      viMeaning:
        'Chào buổi chiều. Hãy nói về quê hương của bạn. Bạn lớn lên ở đâu và bạn trân trọng điều gì nhất khi sống tại đó?',
      coachingTip:
        'Dùng tính từ cụ thể như "vibrant", "walkable", "hospitable" thay cho "very nice".',
      suggestedReplies: [
        {
          en: 'I grew up in Hanoi, a historic yet vibrant city famous for its street food and tree-lined lakes.',
          vi: 'Tôi lớn lên ở Hà Nội, một thành phố cổ kính nhưng sôi động nổi tiếng với ẩm thực đường phố và những hồ rợp bóng cây.',
        },
      ],
    },
  },
  {
    id: 'ielts-part2-cuecard',
    category: 'ielts',
    categoryLabel: 'Phòng thi IELTS Speaking',
    level: IeltsLevel.BAND_5,
    title: 'IELTS Speaking Part 2: A Memorable Journey / Achievement',
    setting: 'Cue Card 2 phút kể chuyện quá khứ có cảm xúc',
    roleAi: 'Giám khảo IELTS Listening attentively & hỏi câu Follow-up',
    roleUser: 'Thí sinh trình bày câu chuyện theo mạch mở – thân – kết',
    missionVi:
      'Chia chính xác Quá khứ đơn & Quá khứ tiếp diễn, lồng ghép cảm xúc và bài học rút ra.',
    keyVocab: ['memorable', 'encounter', 'broaden horizons', 'resilience'],
    opener: {
      enReply:
        'I would like you to describe a memorable journey or personal achievement you are proud of. Where did it happen, what challenges came up, and why was it meaningful?',
      viMeaning:
        'Tôi muốn bạn mô tả một chuyến đi đáng nhớ hoặc thành tựu cá nhân mà bạn tự hào. Nó diễn ra ở đâu, có thử thách gì và vì sao lại ý nghĩa?',
      coachingTip:
        'Đừng quên chia quá khứ động từ bất quy tắc (took, felt, taught, overcame).',
      suggestedReplies: [
        {
          en: 'Two years ago, I cycled across central Vietnam with two classmates, which genuinely tested our resilience.',
          vi: 'Hai năm trước tôi đạp xe xuyên miền Trung cùng hai bạn cùng lớp, điều thực sự thử thách sức bền của chúng tôi.',
        },
      ],
    },
  },
  {
    id: 'ielts-part3-ai-jobs',
    category: 'ielts',
    categoryLabel: 'Phòng thi IELTS Speaking',
    level: IeltsLevel.BAND_6,
    title: 'IELTS Speaking Part 3: AI & Future of Employment',
    setting: 'Thảo luận chuyên sâu hai chiều chuẩn Band 6.5 – 7.5',
    roleAi: 'Giám khảo IELTS Part 3 đặt câu hỏi phản biện',
    roleUser: 'Thí sinh phân tích đa chiều & đưa ví dụ',
    missionVi:
      'Dùng từ nối nhượng bộ (While / That being said) và câu điều kiện giả định.',
    keyVocab: ['automation', 'augment', 'displacement', 'reskilling'],
    opener: {
      enReply:
        'In your view, will artificial intelligence create more fulfilling careers or primarily displace human workers over the next decade?',
      viMeaning:
        'Theo quan điểm của bạn, trí tuệ nhân tạo sẽ tạo ra nhiều nghề nghiệp ý nghĩa hơn hay chủ yếu thay thế lao động con người trong thập kỷ tới?',
      coachingTip:
        'Tránh trả lời một chiều — công nhận rủi ro ở việc lặp lại rồi nêu cơ hội từ đào tạo lại (reskilling).',
      suggestedReplies: [
        {
          en: 'Broadly speaking, routine administrative roles face displacement; that being said, AI also augments human creativity in healthcare and engineering.',
          vi: 'Nói chung các công việc hành chính lặp lại đối mặt nguy cơ bị thay thế; tuy vậy AI cũng bổ trợ sáng tạo con người trong y tế và kỹ thuật.',
        },
      ],
    },
  },
  {
    id: 'ielts-part3-climate-policy',
    category: 'ielts',
    categoryLabel: 'Phòng thi IELTS Speaking',
    level: IeltsLevel.BAND_7,
    title: 'IELTS Speaking Part 3: Climate Action & Urban Transit',
    setting: 'Phản biện chính sách đô thị & môi trường Band 7.5+',
    roleAi: 'Giám khảo IELTS Senior Examiner',
    roleUser: 'Thí sinh lập luận chính sách chặt chẽ',
    missionVi:
      'Áp dụng Hedging Language, Phrasal Verbs học thuật (phase out, stem from) và 1 câu đảo ngữ tự nhiên.',
    keyVocab: ['mitigate', 'subsidize', 'phase out', 'carbon emissions'],
    opener: {
      enReply:
        'Should governments penalize private car owners through congestion charges, or focus on subsidizing public rail instead?',
      viMeaning:
        'Chính phủ nên đánh phí tắc nghẽn lên chủ ô tô cá nhân hay tập trung trợ cấp đường sắt công cộng?',
      coachingTip:
        'Kết hợp cả 2 hướng ("carrot and stick approach") sẽ cho câu trả lời cực sâu sắc.',
      suggestedReplies: [
        {
          en: 'Only by pairing affordable public transit with reasonable congestion fees can cities persuade commuters to leave cars at home.',
          vi: 'Chỉ bằng cách kết hợp giao thông công cộng hợp túi tiền với phí tắc nghẽn hợp lý thì thành phố mới thuyết phục người đi làm bỏ xe cá nhân.',
        },
      ],
    },
  },
  {
    id: 'ielts-part3-band8-ethics',
    category: 'ielts',
    categoryLabel: 'Phòng thi IELTS Speaking',
    level: IeltsLevel.BAND_8,
    title: 'IELTS Speaking Mastery (Band 8.5): Global Culture & Media',
    setting: 'Tranh luận chuyên sâu về toàn cầu hóa, truyền thông & bản sắc',
    roleAi: 'Giám khảo IELTS chấm khắt khe Lexical Precision',
    roleUser: 'Thí sinh Band 8.0+ giữ phong thái điềm tĩnh, tinh tế',
    missionVi:
      'Thể hiện quan điểm tinh tế, sử dụng Collocations C1/C2 tự nhiên không gượng ép.',
    keyVocab: ['homogenization', 'indigenous', 'scrutinize', 'nuanced'],
    opener: {
      enReply:
        'Some commentators argue that global streaming platforms are eroding distinct national storytelling traditions. To what extent do you agree?',
      viMeaning:
        'Một số nhà bình luận cho rằng nền tảng phát trực tuyến toàn cầu đang làm mai một truyền thống kể chuyện bản sắc dân tộc. Bạn đồng ý đến mức nào?',
      coachingTip:
        'Dùng "Granted, ...; nevertheless, ..." để cân bằng góc nhìn sắc nét.',
      suggestedReplies: [
        {
          en: 'Granted, commercial algorithms can favour formulaic blockbusters; yet they have simultaneously given independent local films unprecedented international audiences.',
          vi: 'Công nhận thuật toán thương mại có thể ưu ái phim bom tấn rập khuôn; nhưng đồng thời chúng cũng mang đến lượng khán giả quốc tế chưa từng có cho phim độc lập địa phương.',
        },
      ],
    },
  },
  {
    id: 'academic-oxford-tutorial',
    category: 'academic',
    categoryLabel: 'Đại học & Du học',
    level: IeltsLevel.BAND_6,
    title: 'University Seminar: Defending Your Research Topic',
    setting: 'Phòng seminar đại học Anh Quốc cùng giảng viên hướng dẫn',
    roleAi: 'Dr. Bennett — Giảng viên hướng dẫn luận văn',
    roleUser: 'Sinh viên trình bày & thu hẹp phạm vi đề tài nghiên cứu',
    missionVi:
      'Giải thích phương pháp nghiên cứu (methodology) và bảo vệ câu hỏi nghiên cứu rõ ràng.',
    keyVocab: ['methodology', 'hypothesis', 'empirical', 'narrow down'],
    opener: {
      enReply:
        'Welcome to the tutorial. Your draft proposal on urban green roofs looks promising, though the scope feels quite broad. How do you plan to narrow down your research question?',
      viMeaning:
        'Chào em đến buổi hướng dẫn. Bản đề cương về mái nhà xanh đô thị khá hứa hẹn, nhưng phạm vi hơi rộng. Em dự định thu hẹp câu hỏi nghiên cứu ra sao?',
      coachingTip:
        'Dùng động từ học thuật: focus exclusively on, compare two districts, collect empirical data.',
      suggestedReplies: [
        {
          en: 'I plan to narrow down the study to comparing rooftop temperatures across ten public schools in District 1 over one dry season.',
          vi: 'Em dự định thu hẹp nghiên cứu lại còn so sánh nhiệt độ mái nhà tại mười trường công ở Quận 1 trong một mùa khô ạ.',
        },
      ],
    },
  },
  {
    id: 'academic-library-help',
    category: 'academic',
    categoryLabel: 'Đại học & Du học',
    level: IeltsLevel.FOUNDATION,
    title: 'Campus Life: Registering at the University Library',
    setting: 'Quầy dịch vụ thư viện (sát bối cảnh IELTS Listening Part 1)',
    roleAi: 'Thủ thư đại học thân thiện',
    roleUser: 'Tân sinh viên hỏi quy định mượn sách và đặt phòng học nhóm',
    missionVi:
      'Đặt câu hỏi lịch sự (Could you tell me..., Would it be possible to...) và xác nhận thông tin giờ giấc.',
    keyVocab: ['assignment', 'quiet zone', 'accessible', 'deadline'],
    opener: {
      enReply:
        'Good morning! Welcome to the Main Library desk. Are you here to activate your student library card or book a group study room?',
      viMeaning:
        'Chào buổi sáng! Chào mừng đến quầy Thư viện Chính. Bạn đến kích hoạt thẻ thư viện sinh viên hay đặt phòng học nhóm?',
      suggestedReplies: [
        {
          en: 'Hi! I would like to activate my card and also ask how many textbooks I can borrow at once.',
          vi: 'Chào chị! Em muốn kích hoạt thẻ và hỏi xem em được mượn tối đa bao nhiêu giáo trình cùng lúc ạ.',
        },
      ],
    },
  },
  {
    id: 'workplace-tech-interview',
    category: 'workplace',
    categoryLabel: 'Công sở & Phỏng vấn Quốc tế',
    level: IeltsLevel.BAND_7,
    title: 'Global Job Interview: Behavioral Question (STAR Method)',
    setting:
      'Phỏng vấn tuyển dụng bằng tiếng Anh cho vị trí tại tập đoàn đa quốc gia',
    roleAi: 'Hiring Manager từ trụ sở London',
    roleUser:
      'Ứng viên trả lời theo mô hình STAR (Situation–Task–Action–Result)',
    missionVi:
      'Kể rõ tình huống khó, hành động chủ động của bạn và kết quả đo lường được.',
    keyVocab: ['collaborate', 'deadline', 'streamline', 'outcome'],
    opener: {
      enReply:
        'Thanks for joining us today. Could you walk me through a time when a project faced an unexpected setback and how you helped your team get back on track?',
      viMeaning:
        'Cảm ơn bạn đã tham gia hôm nay. Bạn có thể kể về một lần dự án gặp trục trặc bất ngờ và cách bạn giúp nhóm quay lại đúng tiến độ không?',
      coachingTip:
        'Bắt đầu ngắn gọn bằng bối cảnh rồi nhấn mạnh hành động cụ thể của chính bạn ("I took the initiative to...").',
      suggestedReplies: [
        {
          en: 'Last quarter a key vendor missed a shipment, so I immediately reorganized our milestones and negotiated a backup supplier, delivering two days ahead of launch.',
          vi: 'Quý trước một nhà cung cấp bị trễ hàng, nên tôi lập tức sắp xếp lại các mốc tiến độ và đàm phán nhà cung cấp dự phòng, hoàn thành sớm hơn ngày ra mắt hai ngày.',
        },
      ],
    },
  },
  {
    id: 'workplace-standup-negotiation',
    category: 'workplace',
    categoryLabel: 'Công sở & Phỏng vấn Quốc tế',
    level: IeltsLevel.BAND_6,
    title: 'Workplace Meeting: Negotiating a Realistic Deadline',
    setting: 'Cuộc họp dự án quốc tế bàn về tiến độ ra mắt sản phẩm',
    roleAi: 'Project Director yêu cầu rút ngắn lịch giao hàng',
    roleUser:
      'Trưởng nhóm kỹ thuật thuyết phục giữ chất lượng & đề xuất phương án chia giai đoạn',
    missionVi:
      'Dùng ngôn ngữ ngoại giao lịch sự (While I completely appreciate..., A more pragmatic option would be...).',
    keyVocab: ['pragmatic', 'phased', 'trade-off', 'viable'],
    opener: {
      enReply:
        'The marketing team wants to bring the launch forward by ten days. Can your team squeeze everything into the new timeline?',
      viMeaning:
        'Đội marketing muốn đẩy ngày ra mắt sớm hơn mười ngày. Nhóm bạn có thể dồn mọi thứ vào lịch mới không?',
      suggestedReplies: [
        {
          en: 'While I appreciate the urgency, rushing testing carries quality trade-offs. A more pragmatic approach is a phased rollout starting with core features.',
          vi: 'Dù tôi rất hiểu tính cấp bách, gấp rút khâu kiểm thử sẽ phải đánh đổi chất lượng. Cách tiếp cận thực tế hơn là ra mắt theo giai đoạn từ các tính năng lõi.',
        },
      ],
    },
  },
];
