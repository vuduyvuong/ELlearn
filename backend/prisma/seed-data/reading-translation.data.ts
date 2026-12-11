import { IeltsLevel } from '@prisma/client';

export interface SeedReadingPassage {
  slug: string;
  level: IeltsLevel;
  orderIndex: number;
  lengthType: 'MEDIUM' | 'LONG';
  title: string;
  titleVi: string;
  topic: string;
  estimatedMinutes: number;
  contentEn: string;
  paragraphsVi: string[];
  vocabNotes: { word: string; phonetic: string; meaning: string; band?: string }[];
  grammarNotes: { pattern: string; meaning: string; nuance: string }[];
  questions: {
    orderIndex: number;
    questionEn: string;
    questionVi: string;
    options: string[];
    correctIndex: number;
    explanationVi: string;
    evidenceQuote: string;
  }[];
}

export interface SeedTranslationSet {
  slug: string;
  level: IeltsLevel;
  orderIndex: number;
  difficulty: number;
  title: string;
  topic: string;
  description: string;
  targetGrammar: { pattern: string; meaning: string; usageNote: string }[];
  coreVocab: { word: string; phonetic: string; meaning: string }[];
  items: {
    orderIndex: number;
    difficulty: number;
    vietnamesePrompt: string;
    contextNote: string;
    focusGrammar: string;
    hintVocab: { vi: string; en: string; phonetic: string }[];
    sampleAnswers: { en: string; bandNote: string }[];
    keyTokens: string[];
    breakdown: { chunk: string; role: string; explanationVi: string }[];
    explanationVi: string;
  }[];
}

export const IELTS_READING_PASSAGES: SeedReadingPassage[] = [
  {
    slug: 'foundation-community-libraries-digital-age',
    level: IeltsLevel.FOUNDATION,
    orderIndex: 1,
    lengthType: 'MEDIUM',
    title: 'Why Public Libraries Still Thrive in the Digital Age',
    titleVi: 'Vì sao thư viện công cộng vẫn phát triển mạnh trong kỷ nguyên số',
    topic: 'Education & Community',
    estimatedMinutes: 5,
    contentEn: `Many observers predicted twenty years ago that smartphones and e-books would make public libraries obsolete. Instead, visitor numbers in dozens of cities have steadily grown because modern libraries have reinvented themselves as inclusive community hubs.

Beyond lending printed novels and academic textbooks, neighbourhood libraries now provide free high-speed Wi-Fi, quiet co-working desks, and digital literacy classes for senior citizens. For students living in crowded apartments, these welcoming spaces offer a rare distraction-free study environment at zero cost.

Equally important is the social role of libraries. Unlike commercial coffee shops where visitors feel pressured to purchase drinks, a library welcomes every resident regardless of income, fostering lifelong curiosity and neighbourhood connection.`,
    paragraphsVi: [
      'Nhiều nhà quan sát từng dự đoán hai mươi năm trước rằng điện thoại thông minh và sách điện tử sẽ khiến thư viện công cộng trở nên lỗi thời. Thay vào đó, lượng khách ghé thăm tại hàng chục thành phố đã tăng đều đặn vì các thư viện hiện đại tự làm mới mình thành trung tâm cộng đồng rộng mở.',
      'Vượt ra ngoài việc cho mượn tiểu thuyết in và giáo trình học thuật, thư viện khu phố nay cung cấp Wi-Fi tốc độ cao miễn phí, bàn làm việc yên tĩnh và lớp kỹ năng số cho người cao tuổi. Với sinh viên sống trong căn hộ chật chội, không gian thân thiện này mang lại môi trường học tập ít xao nhãng mà không tốn chi phí.',
      'Quan trọng không kém là vai trò xã hội của thư viện. Khác với các quán cà phê thương mại nơi khách cảm thấy áp lực phải mua đồ uống, thư viện chào đón mọi cư dân bất kể thu nhập, nuôi dưỡng tinh thần ham học hỏi suốt đời và sự gắn kết khu phố.',
    ],
    vocabNotes: [
      { word: 'obsolete', phonetic: '/ˌɒbsəˈliːt/', meaning: 'lỗi thời, không còn được dùng', band: 'Band 6.5' },
      { word: 'inclusive', phonetic: '/ɪnˈkluːsɪv/', meaning: 'rộng mở, hòa nhập mọi đối tượng', band: 'Band 6.5' },
      { word: 'foster', phonetic: '/ˈfɒstə/', meaning: 'nuôi dưỡng, thúc đẩy', band: 'Band 7.0' },
    ],
    grammarNotes: [
      { pattern: 'Instead, S + have + V3', meaning: 'Thay vào đó, xu hướng đã diễn ra trái dự đoán', nuance: 'Dùng Hiện tại hoàn thành để nhấn mạnh xu hướng kéo dài tới nay.' },
      { pattern: 'regardless of + N', meaning: 'bất kể (thu nhập / độ tuổi)', nuance: 'Cụm giới từ rất tự nhiên cho các bài luận về công bằng xã hội.' },
    ],
    questions: [
      {
        orderIndex: 1,
        questionEn: 'Why have visitor numbers at many public libraries increased despite e-books?',
        questionVi: 'Vì sao lượng khách tới nhiều thư viện công cộng vẫn tăng bất chấp sách điện tử?',
        options: [
          'They have transformed into multi-purpose community centres.',
          'Printed books have become cheaper than smartphones.',
          'Commercial coffee shops banned students from studying.',
          'E-books are no longer popular among young readers.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 1 nêu rõ thư viện đã tự làm mới thành các trung tâm cộng đồng rộng mở (inclusive community hubs).',
        evidenceQuote: 'visitor numbers in dozens of cities have steadily grown because modern libraries have reinvented themselves as inclusive community hubs.',
      },
      {
        orderIndex: 2,
        questionEn: 'Who specifically benefits from digital literacy classes mentioned in paragraph 2?',
        questionVi: 'Nhóm đối tượng nào được nhắc cụ thể là hưởng lợi từ các lớp kỹ năng số ở đoạn 2?',
        options: ['Elderly residents', 'Elementary school teachers', 'Software engineers', 'Local café owners'],
        correctIndex: 0,
        explanationVi: '"senior citizens" được paraphrase thành "Elderly residents" trong đáp án đúng.',
        evidenceQuote: 'neighbourhood libraries now provide free high-speed Wi-Fi, quiet co-working desks, and digital literacy classes for senior citizens.',
      },
      {
        orderIndex: 3,
        questionEn: 'How do libraries differ from commercial coffee shops according to the passage?',
        questionVi: 'Thư viện khác quán cà phê thương mại ở điểm nào theo bài đọc?',
        options: [
          'They impose no spending obligation on visitors.',
          'They stay open twenty-four hours a day.',
          'They serve complimentary snacks to students.',
          'They prohibit laptop usage.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 3 đối chiếu: tại quán cà phê khách áp lực phải mua đồ uống, còn thư viện chào đón mọi người bất kể thu nhập.',
        evidenceQuote: 'Unlike commercial coffee shops where visitors feel pressured to purchase drinks, a library welcomes every resident regardless of income',
      },
    ],
  },
  {
    slug: 'band5-urban-cycling-networks',
    level: IeltsLevel.BAND_5,
    orderIndex: 2,
    lengthType: 'MEDIUM',
    title: 'How Protected Bike Lanes Reshape Urban Commuting',
    titleVi: 'Làn xe đạp riêng biệt tái định hình việc đi lại đô thị ra sao',
    topic: 'Urbanization & Transport',
    estimatedMinutes: 6,
    contentEn: `For decades, municipal planners assumed that residents avoided cycling primarily because of hills or unpredictable weather. However, transport surveys across Europe and East Asia consistently reveal that the single biggest barrier is fear of sharing fast-moving lanes with cars and trucks.

When cities construct physically separated cycle tracks—shielded from motor traffic by concrete kerbs or planted buffers—ridership often doubles within three years. Notably, safer lanes attract not only young commuters but also families riding with children and older adults running local errands.

Beyond reducing tailpipe emissions and easing rush-hour congestion, expanded cycling networks deliver measurable retail benefits. Studies in Copenhagen and Seville found that cyclists stop at neighbourhood bakeries and bookshops more frequently than drivers who bypass local streets on highways.`,
    paragraphsVi: [
      'Suốt nhiều thập kỷ, các nhà quy hoạch đô thị từng cho rằng cư dân ngại đạp xe chủ yếu vì dốc hoặc thời tiết thất thường. Tuy nhiên, các khảo sát giao thông khắp châu Âu và Đông Á liên tục chỉ ra rằng rào cản lớn nhất là nỗi sợ phải đi chung làn tốc độ cao với ô tô và xe tải.',
      'Khi thành phố xây dựng đường xe đạp tách biệt vật lý—được che chắn khỏi xe cơ giới bằng bó vỉa bê tông hoặc dải cây xanh—lượng người đạp xe thường tăng gấp đôi trong vòng ba năm. Đáng chú ý, làn đường an toàn không chỉ hút người đi làm trẻ mà cả gia đình chở trẻ nhỏ và người lớn tuổi đi việc lặt vặt.',
      'Bên cạnh giảm khí thải ống xả và giảm ùn tắc giờ cao điểm, mạng lưới xe đạp mở rộng mang lại lợi ích bán lẻ đo đếm được. Các nghiên cứu tại Copenhagen và Seville nhận thấy người đi xe đạp ghé tiệm bánh và hiệu sách địa phương thường xuyên hơn tài xế ô tô vốn chạy lướt qua đường cao tốc.',
    ],
    vocabNotes: [
      { word: 'ridership', phonetic: '/ˈraɪdəʃɪp/', meaning: 'lượng người sử dụng phương tiện', band: 'Band 6.5' },
      { word: 'buffer', phonetic: '/ˈbʌfə/', meaning: 'vùng đệm ngăn cách bảo vệ', band: 'Band 7.0' },
      { word: 'bypass', phonetic: '/ˈbaɪpɑːs/', meaning: 'đi vòng qua, bỏ qua không ghé', band: 'Band 6.5' },
    ],
    grammarNotes: [
      { pattern: 'not only ... but also ...', meaning: 'Không chỉ... mà còn...', nuance: 'Mở rộng nhóm đối tượng hưởng lợi tự nhiên.' },
      { pattern: 'Beyond + V-ing', meaning: 'Vượt ra ngoài lợi ích X, còn có Y...', nuance: 'Câu chuyển đoạn cực mượt trong IELTS Writing & Reading.' },
    ],
    questions: [
      {
        orderIndex: 1,
        questionEn: 'According to transport surveys, what most strongly discourages residents from cycling?',
        questionVi: 'Theo các khảo sát giao thông, điều gì cản trở người dân đạp xe mạnh nhất?',
        options: [
          'Safety worries when riding alongside motorized vehicles.',
          'Steep terrain and cold winter rain.',
          'The high purchase cost of modern bicycles.',
          'Lack of bicycle repair shops downtown.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 1 bác bỏ giả định về thời tiết/địa hình và nhấn mạnh rào cản số 1 là nỗi sợ đi chung làn với ô tô và xe tải.',
        evidenceQuote: 'the single biggest barrier is fear of sharing fast-moving lanes with cars and trucks.',
      },
      {
        orderIndex: 2,
        questionEn: 'What happened in cities after physically separated bike tracks were built?',
        questionVi: 'Điều gì xảy ra tại các thành phố sau khi xây làn xe đạp tách biệt vật lý?',
        options: [
          'Cycling participation often rose twofold within a few years.',
          'Car ownership dropped to zero immediately.',
          'Only young commuters started cycling.',
          'Local shop revenues declined sharply.',
        ],
        correctIndex: 0,
        explanationVi: '"doubles within three years" được paraphrase thành "rose twofold within a few years".',
        evidenceQuote: 'ridership often doubles within three years.',
      },
      {
        orderIndex: 3,
        questionEn: 'What economic finding did studies in Copenhagen and Seville highlight?',
        questionVi: 'Phát hiện kinh tế nào được các nghiên cứu ở Copenhagen và Seville nhấn mạnh?',
        options: [
          'Cyclists patronize neighbourhood shops more regularly than motorists.',
          'Bike lanes cost less to pave than pedestrian sidewalks.',
          'Drivers spend twice as much at local bakeries.',
          'Highway tolls funded all new cycle tracks.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 3 chỉ ra người đi xe đạp dừng ghé các tiệm địa phương thường xuyên hơn người lái ô tô.',
        evidenceQuote: 'cyclists stop at neighbourhood bakeries and bookshops more frequently than drivers who bypass local streets on highways.',
      },
    ],
  },
  {
    slug: 'band6-vertical-farming-food-security',
    level: IeltsLevel.BAND_6,
    orderIndex: 3,
    lengthType: 'LONG',
    title: 'Vertical Farming: Promise and Energy Trade-offs',
    titleVi: 'Nông nghiệp thẳng đứng: Triển vọng và bài toán đánh đổi năng lượng',
    topic: 'Science & Agriculture',
    estimatedMinutes: 7,
    contentEn: `As climate volatility disrupts open-field harvests, vertical farming—growing crops in stacked indoor layers under precision LED lighting—has attracted billions in venture investment. By recycling nutrient-rich water through closed-loop hydroponic channels, indoor facilities can use up to 95% less freshwater than conventional agriculture while eliminating chemical pesticide runoff.

Proximity to consumers represents another major advantage. Converting disused urban warehouses into vertical farms slashes transport distances from thousands of kilometres to a few city blocks, preserving crispness and curbing cold-chain refrigeration emissions.

Nevertheless, agronomists warn against viewing vertical farms as a universal cure for global food security. Replacing free sunlight with artificial illumination and climate control demands substantial electricity. Consequently, while indoor farms excel at high-margin leafy greens and culinary herbs, calorie-dense staple crops such as wheat, rice, and maize remain far more viable on traditional farmland unless ultra-cheap renewable energy becomes abundant.`,
    paragraphsVi: [
      'Khi biến động khí hậu làm gián đoạn mùa màng ngoài trời, nông nghiệp thẳng đứng—trồng cây theo tầng trong nhà dưới đèn LED chuẩn xác—đã thu hút hàng tỷ đô vốn đầu tư mạo hiểm. Nhờ tái tuần hoàn nước giàu dinh dưỡng qua hệ thủy canh khép kín, cơ sở trong nhà tiết kiệm tới 95% nước ngọt so với nông nghiệp truyền thống đồng thời loại bỏ dư lượng thuốc trừ sâu trôi ra môi trường.',
      'Vị trí gần người tiêu dùng là lợi thế lớn khác. Chuyển đổi nhà kho đô thị bỏ hoang thành trang trại thẳng đứng cắt giảm quãng đường vận chuyển từ hàng nghìn km xuống vài dãy phố, giữ độ tươi giòn và giảm khí thải chuỗi lạnh.',
      'Tuy vậy, các nhà nông học cảnh báo không nên coi trang trại thẳng đứng là liều thuốc vạn năng cho an ninh lương thực toàn cầu. Thay ánh nắng miễn phí bằng chiếu sáng nhân tạo và kiểm soát khí hậu đòi hỏi lượng điện khổng lồ. Do đó, dù trang trại trong nhà xuất sắc với rau ăn lá và thảo mộc biên lợi nhuận cao, các cây lương thực giàu năng lượng như lúa mì, lúa gạo và ngô vẫn khả thi hơn nhiều trên đồng ruộng truyền thống trừ khi điện tái tạo siêu rẻ trở nên dồi dào.',
    ],
    vocabNotes: [
      { word: 'hydroponic', phonetic: '/ˌhaɪdrəˈpɒnɪk/', meaning: 'thủy canh (không dùng đất)', band: 'Band 7.0' },
      { word: 'runoff', phonetic: '/ˈrʌnɒf/', meaning: 'dòng chảy tràn (cuốn theo hóa chất)', band: 'Band 7.5' },
      { word: 'staple crops', phonetic: '/ˈsteɪpl krɒps/', meaning: 'cây lương thực thiết yếu (gạo, lúa mì)', band: 'Band 7.0' },
    ],
    grammarNotes: [
      { pattern: 'Nevertheless, S + warn against + V-ing', meaning: 'Tuy vậy, giới chuyên môn cảnh báo không nên...', nuance: 'Chuyển mạch phản biện chuẩn Academic Reading Passage 2.' },
      { pattern: 'while + Clause 1, Clause 2', meaning: 'Trong khi vế 1 đúng với rau lá, vế 2 khác hẳn với ngũ cốc', nuance: 'Đối chiếu cân bằng 2 nhóm đối tượng.' },
    ],
    questions: [
      {
        orderIndex: 1,
        questionEn: 'What environmental benefit of closed-loop hydroponics is cited in paragraph 1?',
        questionVi: 'Lợi ích môi trường nào của thủy canh khép kín được nêu ở đoạn 1?',
        options: [
          'Drastic reductions in freshwater use and zero pesticide runoff.',
          'Complete elimination of electricity consumption.',
          'Higher protein content in wheat and maize.',
          'Natural pollination by urban bees.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 1 nêu rõ tiết kiệm tới 95% nước ngọt và loại bỏ dòng chảy thuốc trừ sâu.',
        evidenceQuote: 'indoor facilities can use up to 95% less freshwater than conventional agriculture while eliminating chemical pesticide runoff.',
      },
      {
        orderIndex: 2,
        questionEn: 'Why do agronomists doubt that vertical farming will soon replace traditional grain farms?',
        questionVi: 'Vì sao các nhà nông học nghi ngờ nông nghiệp thẳng đứng sớm thay thế ruộng ngũ cốc truyền thống?',
        options: [
          'Artificial lighting and climate control consume heavy amounts of electricity.',
          'Consumers dislike the taste of indoor-grown rice.',
          'Disused urban warehouses are too small for any crops.',
          'Hydroponic water cannot nourish cereal roots.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 3 giải thích việc thay ánh nắng miễn phí bằng đèn nhân tạo và điều hòa tiêu tốn điện năng lớn.',
        evidenceQuote: 'Replacing free sunlight with artificial illumination and climate control demands substantial electricity.',
      },
      {
        orderIndex: 3,
        questionEn: 'Which crops are currently best suited to indoor vertical farms?',
        questionVi: 'Loại cây trồng nào hiện phù hợp nhất với trang trại thẳng đứng trong nhà?',
        options: ['Leafy greens and culinary herbs', 'Wheat and barley', 'Maize and soybeans', 'Orchard fruit trees'],
        correctIndex: 0,
        explanationVi: 'Đoạn 3 nêu rõ "indoor farms excel at high-margin leafy greens and culinary herbs".',
        evidenceQuote: 'while indoor farms excel at high-margin leafy greens and culinary herbs, calorie-dense staple crops such as wheat, rice, and maize remain far more viable on traditional farmland',
      },
    ],
  },
  {
    slug: 'band7-psychology-of-choice-overload',
    level: IeltsLevel.BAND_7,
    orderIndex: 4,
    lengthType: 'LONG',
    title: 'The Paradox of Choice Overload in Digital Marketplaces',
    titleVi: 'Nghịch lý quá tải lựa chọn trên các sàn thương mại số',
    topic: 'Behavioural Psychology',
    estimatedMinutes: 8,
    contentEn: `Conventional economic theory long equated expanded consumer choice with greater personal welfare: the broader the catalogue, the higher the probability of finding an ideal match. Yet landmark experiments by psychologists Sheena Iyengar and Mark Lepper challenged this tidy premise. When supermarket shoppers were presented with twenty-four flavours of gourmet jam rather than six, more passers-by paused to browse, yet actual purchases plunged nearly tenfold.

Psychologists attribute this "choice overload" to two intertwined cognitive costs. First, evaluating dozens of nearly identical options taxes working memory, triggering decision paralysis. Second, even after making a selection, buyers experience heightened opportunity-cost regret—nagging doubt that an unchosen alternative might have performed marginally better.

In contemporary streaming platforms and e-commerce apps, algorithms attempt to counteract overload through curated top-ten lists and personalized defaults. However, researchers caution that opaque curation trades one dilemma for another: shoppers save mental effort, albeit at the expense of serendipitous discovery and genuine autonomy.`,
    paragraphsVi: [
      'Lý thuyết kinh tế truyền thống lâu nay đánh đồng lựa chọn mở rộng với phúc lợi cá nhân lớn hơn: danh mục càng rộng, xác suất tìm thấy món đồ lý tưởng càng cao. Nhưng thí nghiệm mang tính bước ngoặt của các nhà tâm lý Sheena Iyengar và Mark Lepper đã thách thức tiền đề gọn ghẽ đó. Khi khách siêu thị được bày hai mươi bốn vị mứt thay vì sáu vị, nhiều người dừng lại xem hơn nhưng tỷ lệ mua thật lại giảm gần mười lần.',
      'Các nhà tâm lý quy hiện tượng "quá tải lựa chọn" này cho hai cái giá nhận thức đan xen. Thứ nhất, đánh giá hàng chục phương án gần giống nhau làm kiệt sức trí nhớ làm việc, gây tê liệt quyết định. Thứ hai, ngay cả sau khi đã chọn, người mua vẫn cảm thấy tiếc nuối chi phí cơ hội cao hơn—mối nghi ngờ dai dẳng rằng phương án bị bỏ qua có thể tốt hơn một chút.',
      'Trên các nền tảng phát trực tuyến và ứng dụng mua sắm đương đại, thuật toán tìm cách hóa giải sự quá tải bằng danh sách top 10 tuyển chọn và thiết lập mặc định cá nhân hóa. Tuy nhiên các nhà nghiên cứu cảnh báo rằng việc tuyển chọn thiếu minh bạch lại đánh đổi thế lưỡng nan này lấy thế lưỡng nan khác: người mua đỡ tốn sức suy nghĩ, nhưng đánh đổi bằng cơ hội khám phá tình cờ và quyền tự chủ thực sự.',
    ],
    vocabNotes: [
      { word: 'decision paralysis', phonetic: '/dɪˈsɪʒn pəˈræləsɪs/', meaning: 'sự tê liệt khi ra quyết định', band: 'Band 8.0' },
      { word: 'opaque', phonetic: '/əʊˈpeɪk/', meaning: 'mờ đục, thiếu minh bạch', band: 'Band 8.0' },
      { word: 'serendipitous', phonetic: '/ˌserənˈdɪpɪtəs/', meaning: 'tình cờ đầy thú vị', band: 'Band 8.5' },
    ],
    grammarNotes: [
      { pattern: 'The + comparative..., the + comparative...', meaning: 'Danh mục càng rộng, xác suất càng cao', nuance: 'Xuất hiện tự nhiên ngay câu mở bài Academic.' },
      { pattern: 'albeit at the expense of + N', meaning: 'dù phải đánh đổi bằng...', nuance: 'Cấu trúc Band 8.5 cực sắc bén.' },
    ],
    questions: [
      {
        orderIndex: 1,
        questionEn: 'What unexpected outcome did the supermarket jam experiment reveal?',
        questionVi: 'Kết quả bất ngờ nào được thí nghiệm mứt tại siêu thị hé lộ?',
        options: [
          'A larger display drew more curiosity but led to far fewer sales.',
          'Shoppers preferred buying multiple jars at once.',
          'Six flavours failed to attract any passers-by.',
          'Lower jam prices eliminated decision regret.',
        ],
        correctIndex: 0,
        explanationVi: 'Quầy 24 vị hút nhiều người dừng xem hơn nhưng lượng mua thực tế giảm gần 10 lần.',
        evidenceQuote: 'more passers-by paused to browse, yet actual purchases plunged nearly tenfold.',
      },
      {
        orderIndex: 2,
        questionEn: 'What does "opportunity-cost regret" refer to in paragraph 2?',
        questionVi: 'Cụm "opportunity-cost regret" ở đoạn 2 ám chỉ điều gì?',
        options: [
          'Lingering worry that an unselected option could have been slightly superior.',
          'Forgetting the price of an item before reaching checkout.',
          'Anger over slow delivery speeds.',
          'Refusal to read product specifications.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 2 giải thích ngay sau dấu gạch ngang: nỗi nghi ngờ dai dẳng rằng lựa chọn chưa mua có thể nhỉnh hơn.',
        evidenceQuote: 'nagging doubt that an unchosen alternative might have performed marginally better.',
      },
      {
        orderIndex: 3,
        questionEn: 'What reservation do researchers hold about algorithmic curation?',
        questionVi: 'Các nhà nghiên cứu giữ thái độ dè dặt gì với việc tuyển chọn bằng thuật toán?',
        options: [
          'It reduces mental strain while quietly limiting independent exploration.',
          'It makes streaming subscriptions markedly more expensive.',
          'It forces shoppers to inspect twenty-four options manually.',
          'It fails to personalize defaults accurately.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 3 nêu rõ thuật toán tiết kiệm công sức tinh thần nhưng đánh đổi sự khám phá tình cờ và quyền tự chủ thực sự.',
        evidenceQuote: 'shoppers save mental effort, albeit at the expense of serendipitous discovery and genuine autonomy.',
      },
    ],
  },
  {
    slug: 'band8-ancient-urban-water-engineering',
    level: IeltsLevel.BAND_8,
    orderIndex: 5,
    lengthType: 'LONG',
    title: 'Hydraulic Ingenuity: Lessons from Ancient Monsoon Cities',
    titleVi: 'Trí tuệ thủy lợi: Bài học từ những đô thị gió mùa cổ đại',
    topic: 'History & Environmental Engineering',
    estimatedMinutes: 9,
    contentEn: `Modern stormwater engineering has historically treated intense rainfall as a nuisance to be expelled as swiftly as possible through buried concrete pipes. Yet as cloudbursts grow more erratic across warming subtropical basins, impermeable urban surfaces routinely overwhelm grey drainage networks, turning boulevards into flash-flood channels.

Archaeologists examining pre-industrial monsoon metropolises—notably Angkor in Cambodia and the stepwells of western India—have uncovered a radically different philosophy. Rather than fighting seasonal deluges, ancient hydraulic engineers engineered vast interconnected reservoirs, porous embankments, and cascading tanks that slowed floodwaters, recharged subterranean aquifers, and stored irrigation reserves for parched dry months.

Far from being mere historical curiosities, these decentralized catchments directly inform today’s "sponge city" blueprint. By combining permeable pavements, restored urban wetlands, and terraced retention parks, contemporary architects are rediscovering a timeless principle: urban resilience lies not in sealing nature out, but in harmonizing hydrological cycles with civic design.`,
    paragraphsVi: [
      'Kỹ thuật thoát nước mưa hiện đại trong lịch sử vốn coi mưa lớn là phiền toái cần đẩy đi càng nhanh càng tốt qua các đường ống bê tông ngầm. Thế nhưng khi mưa cực đoan trở nên thất thường hơn khắp các lưu vực cận nhiệt đới đang ấm lên, bề mặt đô thị không thấm nước liên tục làm quá tải mạng lưới thoát nước bê tông, biến đại lộ thành dòng lũ quét.',
      'Các nhà khảo cổ nghiên cứu các siêu đô thị gió mùa tiền công nghiệp—tiêu biểu là Angkor ở Campuchia và giếng bậc thang ở miền tây Ấn Độ—đã phát hiện một triết lý khác hẳn. Thay vì chống lại lũ theo mùa, các kỹ sư thủy lợi cổ đại xây dựng hồ chứa liên thông rộng lớn, bờ đê thấm nước và bể bậc thang làm chậm dòng lũ, bổ cập tầng nước ngầm và tích trữ nước tưới cho những tháng khô hạn.',
      'Hoàn toàn không chỉ là di tích lịch sử để chiêm ngưỡng, các lưu vực phân tán này truyền cảm hứng trực tiếp cho bản thiết kế "thành phố bọt biển" ngày nay. Bằng cách kết hợp vỉa hè thấm nước, đất ngập nước đô thị phục hồi và công viên tích nước bậc thang, các kiến trúc sư đương đại đang tái khám phá một nguyên lý vượt thời gian: sức chống chịu đô thị không nằm ở việc bịt kín thiên nhiên bên ngoài, mà ở sự hòa hợp chu trình thủy văn với quy hoạch cộng đồng.',
    ],
    vocabNotes: [
      { word: 'impermeable', phonetic: '/ɪmˈpɜːmiəbl/', meaning: 'không thấm nước', band: 'Band 8.5' },
      { word: 'subterranean aquifer', phonetic: '/ˌsʌbtəˈreɪniən ˈækwɪfə/', meaning: 'tầng chứa nước ngầm', band: 'Band 8.5' },
      { word: 'catchment', phonetic: '/ˈkætʃmənt/', meaning: 'lưu vực hứng nước', band: 'Band 8.0' },
    ],
    grammarNotes: [
      { pattern: 'Far from being + N, S + V', meaning: 'Hoàn toàn không chỉ là X, mà còn Y', nuance: 'Câu chuyển mạch sang ứng dụng thực tế cực đắt giá Band 8.5.' },
      { pattern: 'lies not in A, but in B', meaning: 'không nằm ở A mà nằm ở B', nuance: 'Câu kết cấu trúc song song ấn tượng.' },
    ],
    questions: [
      {
        orderIndex: 1,
        questionEn: 'Why do conventional underground concrete drainage systems increasingly fail during cloudbursts?',
        questionVi: 'Vì sao hệ thống thoát nước bê tông ngầm truyền thống ngày càng quá tải khi mưa cực đoan?',
        options: [
          'Non-porous urban surfaces channel too much water into pipes at once.',
          'Pipes are frequently blocked by restored urban wetlands.',
          'Rainfall in subtropical basins has ceased completely.',
          'Ancient reservoirs divert rivers into city boulevards.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 1 nêu rõ bề mặt đô thị không thấm nước (impermeable surfaces) làm quá tải hệ thống cống bê tông khi mưa cực đoan.',
        evidenceQuote: 'impermeable urban surfaces routinely overwhelm grey drainage networks, turning boulevards into flash-flood channels.',
      },
      {
        orderIndex: 2,
        questionEn: 'How did hydraulic systems in Angkor and western India handle monsoon rains?',
        questionVi: 'Hệ thống thủy lợi tại Angkor và tây Ấn Độ xử lý mưa gió mùa như thế nào?',
        options: [
          'They slowed and stored floodwaters to replenish groundwater and dry-season supply.',
          'They pumped rainwater rapidly into the ocean via concrete tunnels.',
          'They sealed city streets tightly with polished stone.',
          'They relied solely on seasonal population relocation.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn 2 chỉ ra hệ hồ chứa và bờ đê thấm làm chậm lũ, bổ cập tầng ngầm và dự trữ cho mùa khô.',
        evidenceQuote: 'slowed floodwaters, recharged subterranean aquifers, and stored irrigation reserves for parched dry months.',
      },
      {
        orderIndex: 3,
        questionEn: 'What core principle unites ancient monsoon cities and modern "sponge cities"?',
        questionVi: 'Nguyên lý cốt lõi nào kết nối các đô thị gió mùa cổ đại và "thành phố bọt biển" hiện đại?',
        options: [
          'Working alongside natural water cycles instead of attempting to block them out.',
          'Replacing public parks with deeper underground drainage canals.',
          'Abandoning urban areas located in monsoon climates.',
          'Building taller concrete sea walls around historic temples.',
        ],
        correctIndex: 0,
        explanationVi: 'Câu cuối bài đúc kết: sức chống chịu nằm ở việc hòa hợp chu trình thủy văn với thiết kế đô thị thay vì ngăn chặn thiên nhiên.',
        evidenceQuote: 'urban resilience lies not in sealing nature out, but in harmonizing hydrological cycles with civic design.',
      },
    ],
  },
];

export const IELTS_TRANSLATION_SETS: SeedTranslationSet[] = [
  {
    slug: 'foundation-daily-study-and-habits',
    level: IeltsLevel.FOUNDATION,
    orderIndex: 1,
    difficulty: 1,
    title: 'Diễn đạt thói quen & học tập chuẩn Speaking Part 1',
    topic: 'Daily Life & Study',
    description: 'Chuyển câu tiếng Việt đời thường sang tiếng Anh tự nhiên đúng thì Hiện tại đơn, danh động từ và collocation cơ bản.',
    targetGrammar: [
      { pattern: 'Present Simple + Frequency Adverbs', meaning: 'Thói quen đều đặn', usageNote: 'Chia -s/-es cho chủ ngữ ngôi 3 số ít.' },
      { pattern: 'V-ing as Subject', meaning: 'Danh động từ làm chủ ngữ', usageNote: 'Động từ luôn chia số ít.' },
    ],
    coreVocab: [
      { word: 'consistently', phonetic: '/kənˈsɪstəntli/', meaning: 'đều đặn' },
      { word: 'retain', phonetic: '/rɪˈteɪn/', meaning: 'ghi nhớ lâu' },
      { word: 'commute', phonetic: '/kəˈmjuːt/', meaning: 'đi làm/đi học hằng ngày' },
    ],
    items: [
      {
        orderIndex: 1,
        difficulty: 1,
        vietnamesePrompt: 'Ôn tập từ vựng đều đặn mỗi sáng giúp học viên ghi nhớ từ mới hiệu quả hơn nhiều.',
        contextNote: 'Câu mở rộng Speaking Part 1 / Task 2 Education',
        focusGrammar: 'Gerund Subject + Comparative Modifier',
        hintVocab: [
          { vi: 'ôn tập đều đặn', en: 'reviewing consistently', phonetic: '/rɪˈvjuːɪŋ kənˈsɪstəntli/' },
          { vi: 'ghi nhớ lâu', en: 'retain', phonetic: '/rɪˈteɪn/' },
        ],
        sampleAnswers: [
          { en: 'Reviewing vocabulary consistently every morning helps learners retain new words much more effectively.', bandNote: 'Band 6.5 chuẩn mạch lạc' },
          { en: 'Consistently revising vocabulary each morning enables learners to retain new expressions far more effectively.', bandNote: 'Band 7.5+ nâng cấp collocation' },
        ],
        keyTokens: ['vocabulary', 'morning', 'helps', 'retain', 'effectively'],
        breakdown: [
          { chunk: 'Reviewing vocabulary consistently every morning', role: 'Gerund Subject', explanationVi: 'Cụm danh động từ làm chủ ngữ số ít.' },
          { chunk: 'helps learners retain new words', role: 'Main Verb + Object', explanationVi: '"help + O + V nguyên mẫu" chia số ít "helps".' },
          { chunk: 'much more effectively', role: 'Comparative Adverb', explanationVi: 'Nhấn mạnh mức độ so sánh hơn.' },
        ],
        explanationVi: 'Dùng V-ing đầu câu tránh lỗi lặp "If students review..." và nhớ chia động từ số ít "helps / enables".',
      },
      {
        orderIndex: 2,
        difficulty: 1,
        vietnamesePrompt: 'Có rất nhiều không gian xanh yên tĩnh gần trường đại học của tôi.',
        contextNote: 'Mô tả địa điểm Speaking Part 1',
        focusGrammar: 'There are + Quantifiers (tránh lỗi "Have")',
        hintVocab: [
          { vi: 'không gian xanh yên tĩnh', en: 'peaceful green spaces', phonetic: '/ˈpiːsfl ɡriːn ˈspeɪsɪz/' },
          { vi: 'gần trường đại học', en: 'near my university campus', phonetic: '/nɪə maɪ ˌjuːnɪˈvɜːsəti ˈkæmpəs/' },
        ],
        sampleAnswers: [
          { en: 'There are plenty of peaceful green spaces near my university campus.', bandNote: 'Band 6.0 tự nhiên' },
          { en: 'There is a wide range of tranquil green spaces within walking distance of my university.', bandNote: 'Band 7.5+ diễn đạt tinh tế' },
        ],
        keyTokens: ['there', 'green', 'spaces', 'university'],
        breakdown: [
          { chunk: 'There are plenty of', role: 'Existential Clause', explanationVi: 'Tuyệt đối không dùng "Have many..." dịch từ tiếng Việt.' },
          { chunk: 'peaceful green spaces', role: 'Plural Noun Phrase', explanationVi: 'Cụm danh từ số nhiều đi với "are".' },
        ],
        explanationVi: 'Khi nói "Có..." chỉ sự tồn tại ở một nơi chốn, luôn bắt đầu bằng "There is / There are".',
      },
      {
        orderIndex: 3,
        difficulty: 1,
        vietnamesePrompt: 'Tôi mất khoảng ba mươi phút để đi xe buýt tới công ty mỗi ngày.',
        contextNote: 'Diễn đạt thời gian di chuyển hàng ngày',
        focusGrammar: 'It takes + O + time + to V',
        hintVocab: [
          { vi: 'đi làm hàng ngày', en: 'commute to work', phonetic: '/kəˈmjuːt tuː wɜːk/' },
        ],
        sampleAnswers: [
          { en: 'It takes me about thirty minutes to commute to work by bus every day.', bandNote: 'Band 6.5 chuẩn cấu trúc' },
          { en: 'My daily bus commute to the office takes roughly thirty minutes.', bandNote: 'Band 7.5+ gọn gàng' },
        ],
        keyTokens: ['takes', 'thirty', 'minutes', 'commute', 'bus'],
        breakdown: [
          { chunk: 'It takes me about thirty minutes', role: 'Time Expression', explanationVi: 'Cấu trúc chuẩn "It takes someone + thời gian + to V".' },
          { chunk: 'to commute to work by bus', role: 'Infinitive Phrase', explanationVi: 'Dùng "commute" chính xác và ăn điểm hơn "go".' },
        ],
        explanationVi: 'Cấu trúc "It takes + sb + time + to V" tự nhiên hơn hẳn "I spend 30 minutes to go...".',
      },
    ],
  },
  {
    slug: 'band5-environment-and-policy',
    level: IeltsLevel.BAND_5,
    orderIndex: 2,
    difficulty: 2,
    title: 'Viết câu Nguyên nhân – Nhượng bộ chủ đề Môi trường',
    topic: 'Environment & Policy',
    description: 'Luyện chuyển câu tiếng Việt sang cấu trúc Bị động, Although/Despite và động từ học thuật chủ đề Climate.',
    targetGrammar: [
      { pattern: 'Despite + Noun Phrase', meaning: 'Nhượng bộ không dùng "but"', usageNote: 'Không viết "Despite of".' },
      { pattern: 'Modal Passive (must be + V3)', meaning: 'Đề xuất chính sách khách quan', usageNote: 'Giữ văn phong trang trọng cho Task 2.' },
    ],
    coreVocab: [
      { word: 'carbon emissions', phonetic: '/ˈkɑːbən ɪˈmɪʃnz/', meaning: 'khí thải carbon' },
      { word: 'enforce', phonetic: '/ɪnˈfɔːs/', meaning: 'thực thi nghiêm' },
    ],
    items: [
      {
        orderIndex: 1,
        difficulty: 2,
        vietnamesePrompt: 'Mặc dù chi phí ban đầu cao, năng lượng mặt trời mang lại khoản tiết kiệm lâu dài đáng kể.',
        contextNote: 'Lập luận Writing Task 2 Environment',
        focusGrammar: 'Despite + Noun Phrase',
        hintVocab: [
          { vi: 'chi phí ban đầu cao', en: 'high initial costs', phonetic: '/haɪ ɪˈnɪʃl kɒsts/' },
          { vi: 'tiết kiệm lâu dài đáng kể', en: 'substantial long-term savings', phonetic: '/səbˈstænʃl lɒŋ tɜːm ˈseɪvɪŋz/' },
        ],
        sampleAnswers: [
          { en: 'Despite high initial costs, solar energy delivers substantial long-term savings.', bandNote: 'Band 7.0 sắc gọn' },
          { en: 'Although upfront installation costs are steep, solar power generates considerable long-term savings.', bandNote: 'Band 7.5+ mệnh đề đầy đủ' },
        ],
        keyTokens: ['despite', 'initial', 'solar', 'long-term', 'savings'],
        breakdown: [
          { chunk: 'Despite high initial costs,', role: 'Concessive Phrase', explanationVi: '"Despite" đi trực tiếp với cụm danh từ, không dùng "but" ở vế sau.' },
          { chunk: 'solar energy delivers substantial long-term savings.', role: 'Main Clause', explanationVi: 'Động từ "deliver / generate" đi chuẩn với "savings".' },
        ],
        explanationVi: 'Nhớ quy tắc vàng: KHÔNG BAO GIỜ dùng đồng thời "Although/Despite" và "but" trong cùng một câu.',
      },
      {
        orderIndex: 2,
        difficulty: 2,
        vietnamesePrompt: 'Các quy định nghiêm ngặt hơn cần được thực thi nhằm cắt giảm khí thải công nghiệp.',
        contextNote: 'Câu giải pháp Writing Task 2',
        focusGrammar: 'Modal Passive + in order to',
        hintVocab: [
          { vi: 'quy định nghiêm ngặt hơn', en: 'stricter regulations', phonetic: '/ˈstrɪktə ˌreɡjuˈleɪʃnz/' },
          { vi: 'thực thi', en: 'be enforced', phonetic: '/biː ɪnˈfɔːst/' },
        ],
        sampleAnswers: [
          { en: 'Stricter regulations must be enforced in order to curb industrial emissions.', bandNote: 'Band 7.0 khách quan' },
          { en: 'More stringent environmental regulations ought to be enforced to curtail industrial carbon emissions.', bandNote: 'Band 8.0 Lexical C1' },
        ],
        keyTokens: ['regulations', 'enforced', 'industrial', 'emissions'],
        breakdown: [
          { chunk: 'Stricter regulations must be enforced', role: 'Modal Passive', explanationVi: 'Bị động với động từ khuyết thiếu tăng sắc thái khách quan.' },
          { chunk: 'in order to curb industrial emissions.', role: 'Purpose Clause', explanationVi: '"curb / reduce emissions" là collocation chuẩn IELTS.' },
        ],
        explanationVi: 'Động từ "enforce" luôn đi chuẩn với "regulations / laws" thay vì "do/make laws".',
      },
    ],
  },
  {
    slug: 'band6-technology-and-participle-clauses',
    level: IeltsLevel.BAND_6,
    orderIndex: 3,
    difficulty: 2,
    title: 'Paraphrase & Rút gọn mệnh đề chủ đề AI – Công nghệ',
    topic: 'Technology & AI',
    description: 'Luyện viết câu phức Band 6.5–7.5 dùng Sentential "which" và Mệnh đề phân từ cho chủ đề Trí tuệ nhân tạo.',
    targetGrammar: [
      { pattern: 'Main Clause, which + V(s)', meaning: 'Nhận xét hệ quả cả vế trước', usageNote: 'Chia động từ số ít sau ", which".' },
      { pattern: 'Participle Clause (V-ing / V3)', meaning: 'Rút gọn mệnh đề cùng chủ ngữ', usageNote: 'Kiểm tra chủ ngữ khớp nhau.' },
    ],
    coreVocab: [
      { word: 'automation', phonetic: '/ˌɔːtəˈmeɪʃn/', meaning: 'tự động hóa' },
      { word: 'augment', phonetic: '/ɔːɡˈment/', meaning: 'bổ trợ nâng tầm' },
    ],
    items: [
      {
        orderIndex: 1,
        difficulty: 2,
        vietnamesePrompt: 'Tự động hóa xử lý các tác vụ hành chính lặp lại, điều này cho phép nhân viên tập trung vào công việc sáng tạo.',
        contextNote: 'Thân bài Writing Task 2 Technology',
        focusGrammar: 'Sentential Relative Clause (, which + V-s)',
        hintVocab: [
          { vi: 'tác vụ lặp lại', en: 'repetitive tasks', phonetic: '/rɪˈpetətɪv tɑːsks/' },
          { vi: 'tập trung vào công việc sáng tạo', en: 'focus on creative work', phonetic: '/ˈfəʊkəs ɒn kriˈeɪtɪv wɜːk/' },
        ],
        sampleAnswers: [
          { en: 'Automation handles repetitive clerical tasks, which enables employees to focus on creative work.', bandNote: 'Band 7.0 Sentential Which' },
          { en: 'By automating routine administrative tasks, modern software frees professionals to focus on creative problem-solving.', bandNote: 'Band 8.0 nâng cấp cấu trúc' },
        ],
        keyTokens: ['automation', 'repetitive', 'tasks', 'which', 'creative'],
        breakdown: [
          { chunk: 'Automation handles repetitive clerical tasks,', role: 'Main Clause', explanationVi: 'Mệnh đề nguyên nhân rõ ràng.' },
          { chunk: 'which enables employees to focus on creative work.', role: 'Sentential Relative Clause', explanationVi: '", which" thay cho cả vế trước nên chia "enables" số ít.' },
        ],
        explanationVi: 'Có thể dùng ", which enables..." hoặc rút gọn bằng phân từ ", enabling..." đều đạt điểm Grammar cao.',
      },
      {
        orderIndex: 2,
        difficulty: 3,
        vietnamesePrompt: 'Đối mặt với biến chuyển công nghệ nhanh chóng, nhiều trường đại học đã cập nhật chương trình giảng dạy.',
        contextNote: 'Câu mở đoạn Writing Task 2 Education & Tech',
        focusGrammar: 'Past Participle Clause (Faced with...)',
        hintVocab: [
          { vi: 'đối mặt với', en: 'Faced with', phonetic: '/feɪst wɪð/' },
          { vi: 'chương trình giảng dạy', en: 'curriculum', phonetic: '/kəˈrɪkjələm/' },
        ],
        sampleAnswers: [
          { en: 'Faced with rapid technological shifts, many universities have updated their curricula.', bandNote: 'Band 7.5+ Participle Clause' },
          { en: 'Confronted with rapid technological disruption, numerous universities have overhauled their academic curricula.', bandNote: 'Band 8.5 Lexical C2' },
        ],
        keyTokens: ['faced', 'technological', 'universities', 'curricula'],
        breakdown: [
          { chunk: 'Faced with rapid technological shifts,', role: 'Past Participle Clause', explanationVi: 'Rút gọn từ "Because they are faced with...".' },
          { chunk: 'many universities have updated their curricula.', role: 'Main Clause', explanationVi: 'Chủ ngữ "universities" khớp với phân từ đầu câu.' },
        ],
        explanationVi: '"Faced with + N, S + V" cực kỳ tự nhiên và gọn hơn nhiều so với "When universities face...".',
      },
    ],
  },
  {
    slug: 'band7-inversion-and-policy-solutions',
    level: IeltsLevel.BAND_7,
    orderIndex: 4,
    difficulty: 3,
    title: 'Đảo ngữ & Câu chốt giải pháp Band 7.5 – 8.0',
    topic: 'Policy & Society',
    description: 'Chuyển hóa lập luận tiếng Việt thành cấu trúc đảo ngữ Only by, Were... to và So/Such... that chuẩn C1.',
    targetGrammar: [
      { pattern: 'Only by + V-ing + Aux + S + V', meaning: 'Chỉ bằng cách... mới có thể...', usageNote: 'Đảo trợ động từ ở mệnh đề chính.' },
      { pattern: 'Were + S + to V', meaning: 'Đảo ngữ điều kiện loại 2', usageNote: 'Bỏ "If", giữ "to V".' },
    ],
    coreVocab: [
      { word: 'subsidize', phonetic: '/ˈsʌbsɪdaɪz/', meaning: 'trợ cấp' },
      { word: 'mitigate', phonetic: '/ˈmɪtɪɡeɪt/', meaning: 'giảm thiểu tác hại' },
    ],
    items: [
      {
        orderIndex: 1,
        difficulty: 3,
        vietnamesePrompt: 'Chỉ bằng cách đầu tư vào giao thông công cộng thì các thành phố mới có thể giảm tắc nghẽn bền vững.',
        contextNote: 'Câu kết bài Writing Task 2 Urbanization',
        focusGrammar: 'Only by + V-ing + Inversion',
        hintVocab: [
          { vi: 'đầu tư vào giao thông công cộng', en: 'investing in public transit', phonetic: '/ɪnˈvestɪŋ ɪn ˈpʌblɪk ˈtrænzɪt/' },
          { vi: 'giảm tắc nghẽn', en: 'alleviate congestion', phonetic: '/əˈliːvieɪt kənˈdʒestʃən/' },
        ],
        sampleAnswers: [
          { en: 'Only by investing in public transport can cities sustainably alleviate traffic congestion.', bandNote: 'Band 8.0 chuẩn đảo ngữ' },
          { en: 'Only through sustained investment in mass transit can municipalities durably mitigate rush-hour gridlock.', bandNote: 'Band 8.5 Lexical C2' },
        ],
        keyTokens: ['only', 'investing', 'public', 'can', 'cities', 'congestion'],
        breakdown: [
          { chunk: 'Only by investing in public transport', role: 'Restrictive Condition', explanationVi: 'Sau giới từ "by" luôn dùng V-ing.' },
          { chunk: 'can cities sustainably alleviate traffic congestion.', role: 'Inverted Main Clause', explanationVi: 'Đảo "can" lên trước chủ ngữ "cities".' },
        ],
        explanationVi: 'Đây là cấu trúc ăn điểm chắc chắn nhất ở đoạn kết luận bài Problem–Solution Essay.',
      },
      {
        orderIndex: 2,
        difficulty: 3,
        vietnamesePrompt: 'Nếu chính phủ trợ cấp xe buýt điện, nhiều người đi làm sẽ bỏ xe cá nhân.',
        contextNote: 'Giả thuyết chính sách Band 7.5+',
        focusGrammar: 'Inverted Second Conditional (Were... to)',
        hintVocab: [
          { vi: 'trợ cấp', en: 'subsidize', phonetic: '/ˈsʌbsɪdaɪz/' },
          { vi: 'người đi làm', en: 'commuters', phonetic: '/kəˈmjuːtəz/' },
        ],
        sampleAnswers: [
          { en: 'Were governments to subsidize electric buses, more commuters would abandon private vehicles.', bandNote: 'Band 8.0 đảo ngữ loại 2' },
          { en: 'If authorities subsidized electric bus fares, a larger share of commuters would opt out of private car use.', bandNote: 'Band 7.0 điều kiện chuẩn' },
        ],
        keyTokens: ['were', 'governments', 'subsidize', 'commuters', 'would'],
        breakdown: [
          { chunk: 'Were governments to subsidize electric buses,', role: 'Inverted If-Clause', explanationVi: 'Thay cho "If governments subsidized...".' },
          { chunk: 'more commuters would abandon private vehicles.', role: 'Main Clause', explanationVi: 'Vế chính dùng "would + V-inf".' },
        ],
        explanationVi: 'Dạng "Were + S + to V" ngắn gọn và trang trọng hơn rõ rệt trong bài luận học thuật.',
      },
    ],
  },
  {
    slug: 'band8-nuanced-counterarguments-c2',
    level: IeltsLevel.BAND_8,
    orderIndex: 5,
    difficulty: 3,
    title: 'Phản biện sắc bén & Ngôn ngữ học thuật C2 (Band 8.5)',
    topic: 'Critical Argumentation',
    description: 'Luyện chuyển tải các câu lập luận đa chiều bằng cấu trúc Adj + though, Albeit và Counter-argument C2.',
    targetGrammar: [
      { pattern: 'Adj + though + S + may be', meaning: 'Đảo tính từ nhượng bộ C2', usageNote: 'Không dùng "although".' },
      { pattern: '..., albeit + Adj, ...', meaning: 'Nhượng bộ tinh gọn', usageNote: 'Không kèm mệnh đề S+V.' },
    ],
    coreVocab: [
      { word: 'shortsighted', phonetic: '/ˌʃɔːtˈsaɪtɪd/', meaning: 'thiển cận' },
      { word: 'ramifications', phonetic: '/ˌræmɪfɪˈkeɪʃnz/', meaning: 'hệ lụy sâu xa' },
    ],
    items: [
      {
        orderIndex: 1,
        difficulty: 3,
        vietnamesePrompt: 'Dù chính sách đó nghe hấp dẫn về ngắn hạn, nó lại bỏ qua những hệ lụy môi trường sâu xa.',
        contextNote: 'Câu phản biện Task 2 Band 8.5',
        focusGrammar: 'Fronted Concession (Appealing though...)',
        hintVocab: [
          { vi: 'hấp dẫn', en: 'appealing', phonetic: '/əˈpiːlɪŋ/' },
          { vi: 'hệ lụy môi trường sâu xa', en: 'far-reaching environmental ramifications', phonetic: '/fɑː ˈriːtʃɪŋ ɪnˌvaɪrənˈmentl ˌræmɪfɪˈkeɪʃnz/' },
        ],
        sampleAnswers: [
          { en: 'Appealing though that policy may sound in the short term, it overlooks far-reaching environmental ramifications.', bandNote: 'Band 8.5 chuẩn đảo tính từ' },
          { en: 'While such a measure seems attractive initially, it fails to account for profound ecological consequences.', bandNote: 'Band 7.5+ cân bằng' },
        ],
        keyTokens: ['appealing', 'though', 'policy', 'overlooks', 'environmental', 'ramifications'],
        breakdown: [
          { chunk: 'Appealing though that policy may sound in the short term,', role: 'Fronted Concession', explanationVi: 'Đảo tính từ "Appealing" lên đầu trước "though".' },
          { chunk: 'it overlooks far-reaching environmental ramifications.', role: 'Refutation Clause', explanationVi: 'Cụm "overlook + far-reaching ramifications" chuẩn C2.' },
        ],
        explanationVi: 'Cấu trúc "Adj + though + S + may sound" giúp câu phản biện cực kỳ lịch sự mà đầy sức nặng.',
      },
      {
        orderIndex: 2,
        difficulty: 3,
        vietnamesePrompt: 'Giáo dục trực tuyến mang lại giải pháp linh hoạt, dù chưa trọn vẹn, cho người đi làm bận rộn.',
        contextNote: 'Nhận định tinh tế dùng "albeit"',
        focusGrammar: 'Concise Concession with "albeit"',
        hintVocab: [
          { vi: 'dù chưa trọn vẹn', en: 'albeit imperfect', phonetic: '/ɔːlˈbiːɪt ɪmˈpɜːfɪkt/' },
        ],
        sampleAnswers: [
          { en: 'Online education offers a flexible, albeit imperfect, solution for busy working adults.', bandNote: 'Band 8.5 gọn sắc với albeit' },
          { en: 'Digital courses provide a convenient, albeit incomplete, alternative for full-time professionals.', bandNote: 'Band 8.5 paraphrase' },
        ],
        keyTokens: ['online', 'education', 'flexible', 'albeit', 'imperfect', 'working'],
        breakdown: [
          { chunk: 'Online education offers a flexible,', role: 'Main Claim', explanationVi: 'Nêu ưu điểm chính.' },
          { chunk: 'albeit imperfect, solution', role: 'Albeit Modifier', explanationVi: 'Chèn "albeit + Adj" giữa 2 dấu phẩy không cần S+V.' },
        ],
        explanationVi: 'Nhớ rằng "albeit" chỉ đi với tính từ/trạng từ/cụm giới từ — không viết "albeit it is imperfect".',
      },
    ],
  },
];
