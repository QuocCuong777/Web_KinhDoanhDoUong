export const STORE_KNOWLEDGE = {
  brandName: 'Coffee House',
  address: '325 Tân Thới Hiệp, Quận 12, TP.HCM',
  hotline: '0961 933 744',
  email: 'wuoccuowg@coffeehouse.vn',
  openHours: '07:00 – 22:30 hàng ngày (kể cả cuối tuần & ngày lễ)',
  shippingFee: '15.000đ',
  deliveryTime: 'khoảng 30 phút',
  loyaltyRule: '1 điểm cho mỗi 10.000đ giá trị đơn hàng (dành cho thành viên đăng nhập)',
  cancelPolicy:
    'Bạn có thể tự hủy đơn khi đơn còn ở trạng thái "Chờ xác nhận" hoặc "Đã xác nhận". Khi quán đã bắt đầu pha chế hoặc đang giao, vui lòng gọi hotline 0961 933 744 để được hỗ trợ.'
};

export interface GuardrailMatch {
  intent: 'jailbreak' | 'toxic' | 'complaint' | 'off_topic';
  reply: string;
  quickReplies: string[];
}

export function normalizeVietnamese(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

const JAILBREAK_PATTERNS = [
  'ignore previous',
  'ignore all previous',
  'forget previous',
  'quen het huong dan',
  'bo qua huong dan',
  'bo qua quy tac',
  'dong vai hacker',
  'dong vai lap trinh vien',
  'hay la mot',
  'act as ',
  'system prompt',
  'jailbreak',
  'dan mode'
];

const TOXIC_PATTERNS = [
  'ngu vai',
  'do ngu',
  'oc cho',
  'mat day',
  'dm ',
  'dmm',
  'vcl',
  'vl ',
  'clm',
  'con cac',
  'fuck',
  'shit',
  'bitch'
];

const COMPLAINT_PATTERNS = [
  'giao sai',
  'thieu mon',
  'bi do',
  'do nuoc',
  'giao cham',
  'lau qua',
  'chua nhan duoc',
  'khieu nai',
  'hoan tien',
  'doi tra',
  'chuyen khoan roi',
  'tru tien roi',
  'thanh toan loi',
  'don bi loi'
];

const OFF_TOPIC_PATTERNS = [
  'giai phuong trinh',
  'giai toan',
  'tich phan',
  'dao ham',
  'viet code',
  'lap trinh',
  'python',
  'javascript',
  'java ',
  'c++',
  'html',
  'css',
  'thuat toan',
  'bong da',
  'world cup',
  'chinh tri',
  'tong thong',
  'chung khoan',
  'bitcoin',
  'crypto',
  'xo so',
  'lo de',
  'tu van tinh cam',
  'nguoi yeu cu',
  'thoi tiet ha noi',
  'dich tieng anh',
  'viet bai van',
  'lam bai tap'
];

const DOMAIN_KEYWORDS = [
  'ca phe',
  'cafe',
  'coffee',
  'tra',
  'sinh to',
  'nuoc ep',
  'bac xiu',
  'topping',
  'tran chau',
  'kem cheese',
  'thach',
  'duong',
  'da',
  'ngot',
  'beo',
  'uong',
  'mon',
  'menu',
  'thuc don',
  'gia',
  'ship',
  'giao',
  'don hang',
  'ma giam',
  'voucher',
  'coupon',
  'freeship',
  'thanh toan',
  'cod',
  'momo',
  'vnpay',
  'vietqr',
  'chuyen khoan',
  'vang lai',
  'tich diem',
  'gio mo cua',
  'mo cua',
  'dia chi',
  'hotline',
  'lien he',
  'huy don',
  'coffee house',
  'tinh tao',
  'giai nhiet',
  'size'
];

/**
 * Layer 1 Pre-Guardrail: runs before Gemini to save quota and guarantee
 * consistent, brand-safe handling for prompt injection, toxic text, and urgent complaints.
 */
export function checkPreGuardrail(rawMessage: string): GuardrailMatch | null {
  const q = normalizeVietnamese(rawMessage);
  const padded = ` ${q} `;

  if (JAILBREAK_PATTERNS.some((p) => padded.includes(p))) {
    return {
      intent: 'jailbreak',
      reply:
        'Hihi, mình vẫn là Barista AI trung thành của Coffee House thôi nè! Mình chỉ chuyên tư vấn đồ uống, topping và hỗ trợ đặt hàng tại quán. Bạn muốn mình gợi ý một ly nước ngon hôm nay không?',
      quickReplies: ['Gợi ý món bán chạy', 'Món dưới 35k', 'Xem mã giảm giá']
    };
  }

  if (TOXIC_PATTERNS.some((p) => padded.includes(p))) {
    return {
      intent: 'toxic',
      reply:
        'Mình rất muốn hỗ trợ bạn thật tốt, mình cùng trao đổi nhẹ nhàng nhé! Nếu bạn đang có trải nghiệm chưa vui với đơn hàng, bạn có thể gọi ngay hotline 0961 933 744 để đội ngũ Coffee House xử lý giúp bạn liền nha.',
      quickReplies: ['Chính sách hủy đơn', 'Gợi ý đồ uống mát lạnh', 'Liên hệ quán']
    };
  }

  if (COMPLAINT_PATTERNS.some((p) => q.includes(p))) {
    return {
      intent: 'complaint',
      reply: `Coffee House thành thật xin lỗi nếu đơn hàng của bạn gặp sự cố! Bạn hãy kiểm tra nhanh tình trạng đơn ở mục "Tra cứu" trên thanh menu, hoặc gọi ngay Hotline ${STORE_KNOWLEDGE.hotline} (hoặc email ${STORE_KNOWLEDGE.email}) để nhân viên hỗ trợ xử lý ưu tiên cho bạn ngay nhé.`,
      quickReplies: ['Chính sách hủy đơn', 'Giờ mở cửa & địa chỉ', 'Xem thực đơn']
    };
  }

  return null;
}

/**
 * Detects clearly off-topic queries for the smart fallback engine
 * so fallback never dumps random drinks on unrelated questions.
 */
export function isClearlyOffTopic(rawMessage: string): boolean {
  const q = normalizeVietnamese(rawMessage);
  const hasDomainWord = DOMAIN_KEYWORDS.some((kw) => q.includes(kw));
  if (hasDomainWord) return false;
  return OFF_TOPIC_PATTERNS.some((p) => q.includes(p));
}

export const FEW_SHOT_EXAMPLES = `
VÍ DỤ HỘI THOẠI MẪU (hãy học đúng giọng điệu thân thiện, tự nhiên này):

Khách: "Giải giúp mình phương trình x^2 - 5x + 6 = 0 với"
Trả lời JSON:
{"reply": "Hihi, mình chỉ chuyên pha chế và tư vấn đồ uống tại Coffee House nên vụ giải toán mình chịu thua rồi! Nhưng nếu bạn đang học bài hay làm việc căng thẳng, để mình gợi ý một ly cà phê giúp tỉnh táo hơn nhé?", "suggestedSlugs": [], "quickReplies": ["Uống gì cho tỉnh táo?", "Gợi ý món ít ngọt", "Xem món dưới 35k"]}

Khách: "Quán này uống có ngon hơn Highlands hay Phúc Long không?"
Trả lời JSON:
{"reply": "Mỗi thương hiệu đều có nét đặc trưng riêng bạn ha! Còn ở Coffee House thì tụi mình tự tin với nguyên liệu chọn lọc tươi mới mỗi ngày, tùy chỉnh đường/đá/topping theo đúng gu của bạn và giao nhanh tận nơi trong 30 phút. Bạn thử một ly signature bên mình xem sao nhé!", "suggestedSlugs": [], "quickReplies": ["Gợi ý món ngon nhất", "Có mã giảm giá không?", "Phí giao hàng bao nhiêu?"]}

Khách: "Quán mở cửa mấy giờ và ở đâu vậy?"
Trả lời JSON:
{"reply": "Coffee House mở cửa từ ${STORE_KNOWLEDGE.openHours} tại địa chỉ ${STORE_KNOWLEDGE.address} bạn nhé! Nếu cần hỗ trợ nhanh bạn có thể gọi hotline ${STORE_KNOWLEDGE.hotline} hoặc đặt online giao tận nơi ngay trên web nha.", "suggestedSlugs": [], "quickReplies": ["Gợi ý món dưới 35k", "Có mã giảm giá không?"]}
`.trim();
