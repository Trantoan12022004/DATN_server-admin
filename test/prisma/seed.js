require("dotenv").config();

const crypto = require("crypto");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function hashPassword(value) {
    return crypto.createHash("sha256").update(value).digest("hex");
}
const servicesToEnsure = [
    {
        serviceName: "Gói xét nghiệm Tổng quát cơ bản",
        currentPrice: "555000",
        oldPrice: "750000",
        discount: "26%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["MOST_BOOKED", "FEATURED"],
        category: "GENERAL_HEALTH",
        methods: ["AT_HOME", "AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 16 tuổi",
        description:
            "Gói xét nghiệm giúp đánh giá tình trạng sức khỏe tổng quát, kiểm tra các chỉ số cơ bản về máu, gan, thận, đường huyết và mỡ máu.",
        items: [
            "Tổng phân tích tế bào máu ngoại vi",
            "Glucose máu",
            "Ure máu",
            "Creatinin máu",
            "AST (GOT)",
            "ALT (GPT)",
            "Cholesterol toàn phần",
            "Triglyceride",
        ],
    },
    {
        serviceName: "Gói xét nghiệm Tổng quát nâng cao",
        currentPrice: "890000",
        oldPrice: "1200000",
        discount: "25%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED", "TOP_SEARCHED"],
        category: "GENERAL_HEALTH",
        methods: ["AT_HOME", "AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói kiểm tra sức khỏe nâng cao, phù hợp với người muốn theo dõi định kỳ các chỉ số quan trọng về gan, thận, mỡ máu, đường huyết và nước tiểu.",
        items: [
            "Tổng phân tích tế bào máu",
            "Tổng phân tích nước tiểu",
            "Glucose",
            "HbA1c",
            "Ure",
            "Creatinin",
            "AST",
            "ALT",
            "GGT",
            "HDL-C",
            "LDL-C",
            "Triglyceride",
        ],
    },
    {
        serviceName: "Gói xét nghiệm Mỡ máu",
        currentPrice: "299000",
        oldPrice: "420000",
        discount: "29%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["MOST_BOOKED"],
        category: "GENERAL_HEALTH",
        methods: ["AT_HOME"],
        gender: "ALL",
        ageRange: "Từ 18 tuổi",
        description: "Gói xét nghiệm hỗ trợ đánh giá rối loạn mỡ máu và nguy cơ bệnh lý tim mạch.",
        items: ["Cholesterol toàn phần", "Triglyceride", "HDL-Cholesterol", "LDL-Cholesterol"],
    },
    {
        serviceName: "Gói tầm soát Tiểu đường",
        currentPrice: "359000",
        oldPrice: "500000",
        discount: "28%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["TOP_SEARCHED"],
        category: "GENERAL_HEALTH",
        methods: ["AT_HOME", "AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói xét nghiệm giúp đánh giá nguy cơ rối loạn đường huyết và theo dõi tình trạng tiểu đường.",
        items: ["Glucose máu", "HbA1c", "Insulin", "Tổng phân tích nước tiểu"],
    },
    {
        serviceName: "Gói xét nghiệm Chức năng gan",
        currentPrice: "420000",
        oldPrice: "600000",
        discount: "30%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED"],
        category: "HEPATITIS_B",
        methods: ["AT_HOME", "AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Tất cả",
        description:
            "Gói xét nghiệm đánh giá chức năng gan, phù hợp với người thường xuyên sử dụng rượu bia, thuốc điều trị hoặc có tiền sử bệnh gan.",
        items: ["AST (GOT)", "ALT (GPT)", "GGT", "Bilirubin toàn phần", "Albumin"],
    },
    {
        serviceName: "Gói xét nghiệm Viêm gan B",
        currentPrice: "490000",
        oldPrice: "700000",
        discount: "30%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["TOP_SEARCHED", "FEATURED"],
        category: "HEPATITIS_B",
        methods: ["AT_HOME", "AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Tất cả",
        description:
            "Gói xét nghiệm hỗ trợ phát hiện tình trạng nhiễm virus viêm gan B và đánh giá miễn dịch sau tiêm phòng.",
        items: ["HBsAg", "Anti-HBs", "HBeAg", "Anti-HBe", "Anti-HBc"],
    },
    {
        serviceName: "Gói xét nghiệm Bệnh lây truyền cơ bản",
        currentPrice: "690000",
        oldPrice: "950000",
        discount: "27%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["TOP_SEARCHED"],
        category: "INFECTIOUS_DISEASE",
        methods: ["AT_HOME", "AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 16 tuổi",
        description:
            "Gói xét nghiệm hỗ trợ phát hiện một số bệnh lây truyền phổ biến qua máu và tiếp xúc nguy cơ.",
        items: ["HIV Ag/Ab", "HBsAg", "Anti-HCV", "Giang mai TPHA", "RPR"],
    },
    {
        serviceName: "Gói xét nghiệm Lây truyền tình dục Nam khoa",
        currentPrice: "990000",
        oldPrice: "1350000",
        discount: "27%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["MOST_BOOKED", "TOP_SEARCHED"],
        category: "STD_MALE",
        methods: ["AT_HOSPITAL"],
        gender: "MALE",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói xét nghiệm dành cho nam giới có nhu cầu kiểm tra các bệnh lây truyền qua đường tình dục và sức khỏe nam khoa.",
        items: [
            "Khám nam khoa",
            "HIV Ag/Ab",
            "Giang mai",
            "Lậu cầu",
            "Chlamydia",
            "Mycoplasma",
            "Ureaplasma",
        ],
    },
    {
        serviceName: "Gói khám Nam khoa chuyên sâu",
        currentPrice: "1250000",
        oldPrice: "1700000",
        discount: "26%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED"],
        category: "STD_MALE",
        methods: ["AT_HOSPITAL"],
        gender: "MALE",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói khám chuyên sâu hỗ trợ đánh giá sức khỏe sinh sản nam giới và một số chỉ số nội tiết liên quan.",
        items: [
            "Khám chuyên khoa nam học",
            "Tinh dịch đồ",
            "Testosterone",
            "FSH",
            "LH",
            "Prolactin",
        ],
    },
    {
        serviceName: "Gói khám Tiền hôn nhân cơ bản",
        currentPrice: "1190000",
        oldPrice: "1600000",
        discount: "26%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED", "TOP_SEARCHED"],
        category: "PRE_MARRIAGE",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói khám giúp các cặp đôi kiểm tra sức khỏe tổng quát, bệnh truyền nhiễm và các yếu tố liên quan trước hôn nhân.",
        items: [
            "Tổng phân tích máu",
            "Nhóm máu ABO/Rh",
            "HIV",
            "HBsAg",
            "Anti-HCV",
            "Giang mai",
            "Tổng phân tích nước tiểu",
        ],
    },
    {
        serviceName: "Gói khám Tiền hôn nhân nâng cao",
        currentPrice: "1890000",
        oldPrice: "2500000",
        discount: "24%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED"],
        category: "PRE_MARRIAGE",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói kiểm tra nâng cao cho cặp đôi trước hôn nhân, bao gồm sức khỏe tổng quát, truyền nhiễm và một số xét nghiệm sinh sản.",
        items: [
            "Khám tổng quát",
            "Công thức máu",
            "Đường huyết",
            "Chức năng gan",
            "Chức năng thận",
            "HIV",
            "Viêm gan B",
            "Viêm gan C",
            "Giang mai",
            "Nội tiết sinh sản",
        ],
    },
    {
        serviceName: "Gói tầm soát Ung thư cơ bản",
        currentPrice: "1490000",
        oldPrice: "2100000",
        discount: "29%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["TOP_SEARCHED", "FEATURED"],
        category: "CANCER_SCREENING",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 30 tuổi",
        description: "Gói xét nghiệm hỗ trợ tầm soát sớm một số dấu ấn ung thư thường gặp.",
        items: ["AFP", "CEA", "CA 19-9", "CYFRA 21-1", "NSE"],
    },
    {
        serviceName: "Gói tầm soát Ung thư nữ",
        currentPrice: "1790000",
        oldPrice: "2400000",
        discount: "25%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED"],
        category: "CANCER_SCREENING",
        methods: ["AT_HOSPITAL"],
        gender: "FEMALE",
        ageRange: "Từ 25 tuổi",
        description:
            "Gói tầm soát dành cho nữ giới, hỗ trợ phát hiện sớm một số nguy cơ ung thư thường gặp.",
        items: ["CA 125", "CA 15-3", "CEA", "AFP", "Pap smear", "HPV DNA"],
    },
    {
        serviceName: "Gói khám Sản khoa lần đầu",
        currentPrice: "650000",
        oldPrice: "900000",
        discount: "28%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["MOST_BOOKED"],
        category: "OBSTETRICS",
        methods: ["AT_HOSPITAL"],
        gender: "FEMALE",
        ageRange: "Phụ nữ mang thai",
        description: "Gói khám hỗ trợ đánh giá sức khỏe mẹ và thai trong lần khám thai đầu tiên.",
        items: [
            "Khám sản khoa",
            "Siêu âm thai",
            "Tổng phân tích máu",
            "Tổng phân tích nước tiểu",
            "Đường huyết",
        ],
    },
    {
        serviceName: "Gói xét nghiệm Thai kỳ cơ bản",
        currentPrice: "890000",
        oldPrice: "1250000",
        discount: "29%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED"],
        category: "OBSTETRICS",
        methods: ["AT_HOSPITAL"],
        gender: "FEMALE",
        ageRange: "Phụ nữ mang thai",
        description:
            "Gói xét nghiệm theo dõi sức khỏe thai kỳ, hỗ trợ phát hiện sớm một số bất thường trong quá trình mang thai.",
        items: [
            "Công thức máu",
            "Nhóm máu ABO/Rh",
            "Glucose",
            "HBsAg",
            "HIV",
            "Giang mai",
            "Tổng phân tích nước tiểu",
        ],
    },
    {
        serviceName: "Gói khám sức khỏe Trẻ em cơ bản",
        currentPrice: "390000",
        oldPrice: "550000",
        discount: "29%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["MOST_BOOKED", "FREE_DISCOUNT"],
        category: "CHILDREN",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 2 đến 12 tuổi",
        description:
            "Gói khám giúp phụ huynh theo dõi sức khỏe định kỳ cho trẻ, bao gồm khám tổng quát và một số xét nghiệm cơ bản.",
        items: [
            "Khám nhi tổng quát",
            "Đo chiều cao, cân nặng",
            "Công thức máu",
            "Tổng phân tích nước tiểu",
        ],
    },
    {
        serviceName: "Gói kiểm tra Dinh dưỡng trẻ em",
        currentPrice: "520000",
        oldPrice: "750000",
        discount: "31%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED"],
        category: "CHILDREN",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 1 đến 12 tuổi",
        description:
            "Gói kiểm tra hỗ trợ đánh giá tình trạng dinh dưỡng, thiếu máu và một số vi chất cần thiết ở trẻ.",
        items: [
            "Khám dinh dưỡng",
            "Công thức máu",
            "Sắt huyết thanh",
            "Ferritin",
            "Vitamin D",
            "Canxi máu",
        ],
    },
    {
        serviceName: "Gói khám Bảo hiểm y tế tổng quát",
        currentPrice: "0",
        oldPrice: "350000",
        discount: "Miễn phí",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FREE_DISCOUNT"],
        category: "HEALTH_INSURANCE",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Theo điều kiện BHYT",
        description:
            "Gói hỗ trợ người dùng đặt lịch khám theo bảo hiểm y tế, phù hợp với nhu cầu khám ban đầu tại cơ sở y tế.",
        items: [
            "Tiếp nhận thông tin BHYT",
            "Khám lâm sàng ban đầu",
            "Tư vấn chuyên khoa phù hợp",
            "Hướng dẫn quy trình thanh toán BHYT",
        ],
    },
    {
        serviceName: "Gói tư vấn Sức khỏe theo BHYT",
        currentPrice: "99000",
        oldPrice: "250000",
        discount: "60%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FREE_DISCOUNT", "TOP_SEARCHED"],
        category: "HEALTH_INSURANCE",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Tất cả",
        description:
            "Gói tư vấn hỗ trợ người bệnh hiểu rõ quyền lợi, quy trình khám và lựa chọn dịch vụ phù hợp với bảo hiểm y tế.",
        items: [
            "Kiểm tra thông tin BHYT",
            "Tư vấn quy trình khám",
            "Tư vấn chuyên khoa phù hợp",
            "Hỗ trợ đặt lịch khám",
        ],
    },
    {
        serviceName: "Gói xét nghiệm Tổng quát ưu đãi",
        currentPrice: "199000",
        oldPrice: "550000",
        discount: "64%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FREE_DISCOUNT", "MOST_BOOKED"],
        category: "GENERAL_HEALTH",
        methods: ["AT_HOME"],
        gender: "ALL",
        ageRange: "Từ 16 tuổi",
        description:
            "Gói xét nghiệm ưu đãi giúp người dùng kiểm tra nhanh một số chỉ số sức khỏe quan trọng với chi phí tiết kiệm.",
        items: ["Công thức máu", "Glucose máu", "AST", "ALT", "Creatinin"],
    },
    {
        serviceName: "Gói kiểm tra Sức khỏe định kỳ doanh nghiệp",
        currentPrice: "790000",
        oldPrice: "1100000",
        discount: "28%",
        imageUrl:
            "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
        tags: ["FEATURED", "MOST_BOOKED"],
        category: "GENERAL_HEALTH",
        methods: ["AT_HOSPITAL"],
        gender: "ALL",
        ageRange: "Từ 18 tuổi",
        description:
            "Gói khám phù hợp cho người đi làm hoặc doanh nghiệp cần kiểm tra sức khỏe định kỳ cho nhân sự.",
        items: [
            "Khám nội tổng quát",
            "Công thức máu",
            "Tổng phân tích nước tiểu",
            "Đường huyết",
            "Chức năng gan",
            "Chức năng thận",
            "Mỡ máu",
            "X-quang tim phổi",
        ],
    },
];

async function main() {
    // 1) Seed banners
    const bannersToEnsure = [
        {
            imageUrl: "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777572702/1_xw697e.png",
            targetUrl: "https://example.com/promo-1",
        },
        {
            imageUrl: "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777572702/2_fdbtyb.png",
            targetUrl: "https://example.com/promo-2",
        },
        {
            imageUrl: "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777572703/3_u2swfg.png",
            targetUrl: "https://example.com/promo-2",
        },
        {
            imageUrl: "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777572703/4_jbj11f.png",
            targetUrl: "https://example.com/promo-2",
        },
        {
            imageUrl: "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777572704/5_spc2gw.png",
            targetUrl: "https://example.com/promo-3",
        },
    ];

    for (const b of bannersToEnsure) {
        const exists = await prisma.banner.findFirst({
            where: { imageUrl: b.imageUrl, targetUrl: b.targetUrl ?? null },
            select: { id: true },
        });
        if (!exists) await prisma.banner.create({ data: b });
    }

    // 2) Seed services
    for (const s of servicesToEnsure) {
        const exists = await prisma.service.findFirst({
            where: { serviceName: s.serviceName },
            select: { id: true },
        });

        if (!exists) {
            await prisma.service.create({
                data: {
                    serviceName: s.serviceName,
                    currentPrice: s.currentPrice,
                    oldPrice: s.oldPrice,
                    discount: s.discount,
                    imageUrl: s.imageUrl,
                    tags: s.tags,
                    category: s.category,
                    methods: s.methods,
                    gender: s.gender,
                    ageRange: s.ageRange,
                    description: s.description,
                    items: {
                        create: s.items.map((name, index) => ({
                            name,
                            order: index + 1,
                        })),
                    },
                },
            });
        }
    }

    // 3) Seed users
    const usersToEnsure = [
        {
            fullName: "Nguyen Van Ong",
            phone: "0909009001",
            email: "ong@example.com",
            hashPassword: hashPassword("123456"),
            birthDate: new Date("1952-02-10"),
            gender: "MALE",
            avatarUrl: "https://i.pravatar.cc/150?img=20",
            province: "TP. Ho Chi Minh",
            district: "1",
            ward: "Ben Nghe",
            addressDetail: "10 Le Loi",
        },
        {
            fullName: "Nguyen Van Chau",
            phone: "0909009002",
            email: "chau@example.com",
            hashPassword: hashPassword("123456"),
            birthDate: new Date("2012-07-15"),
            gender: "MALE",
            avatarUrl: "https://i.pravatar.cc/150?img=8",
            province: "TP. Ho Chi Minh",
            district: "Binh Thanh",
            ward: "Phuong 25",
            addressDetail: "12 Nguyen Huu Canh",
        },
    ];

    const medicalRecordsToEnsure = [
        {
            userPhone: "0909009001",
            appointment: {
                phone: "0909009001",
                serviceName: "Gói xét nghiệm Tổng quát cơ bản",
                scheduledDate: new Date("2026-05-24T13:00:00"),
            },
            medicalRecordName: "Kham suc khoe tong quat",
            sid: "MR-ONG-2026-0001",
            note: "Theo doi huyet ap va mo mau.",
            labResults: [
                {
                    testName: "Huyet ap tam thu",
                    resultValue: "125",
                    normalRange: "90 - 140",
                    unit: "mmHg",
                },
                {
                    testName: "Cholesterol toan phan",
                    resultValue: "5.8",
                    normalRange: "3.9 - 5.2",
                    unit: "mmol/L",
                },
                {
                    testName: "Triglyceride",
                    resultValue: "1.9",
                    normalRange: "< 1.7",
                    unit: "mmol/L",
                },
            ],
            imagingResults: [
                {
                    imageUrls: [
                        "https://media-cdn-v2.laodong.vn/Storage/NewsPortal/2021/3/4/885643/Chup-Xquang-Tiem-Thu.jpg",
                        "https://media-cdn-v2.laodong.vn/Storage/NewsPortal/2021/3/4/885643/Chup-Xquang-Tiem-Thu.jpg",
                    ],
                    resultText: "Tim, pho khong thay ton thuong ro.",
                    conclusionText: "Chua ghi nhan bat thuong dang ke.",
                },
            ],
        },
        {
            userPhone: "0909009002",
            appointment: {
                phone: "0909009002",
                serviceName: "Gói kiểm tra Dinh dưỡng trẻ em",
                scheduledDate: new Date("2026-05-25T16:00:00"),
            },
            medicalRecordName: "Kham suc khoe tre em",
            sid: "MR-CHAU-2026-0001",
            note: "Danh gia the chat va vitamin.",
            labResults: [
                {
                    testName: "Hemoglobin",
                    resultValue: "12.8",
                    normalRange: "11.5 - 15.5",
                    unit: "g/dL",
                },
                {
                    testName: "Vitamin D",
                    resultValue: "28",
                    normalRange: "20 - 50",
                    unit: "ng/mL",
                },
            ],
            imagingResults: [
                {
                    imageUrls: [
                        "https://media-cdn-v2.laodong.vn/Storage/NewsPortal/2021/3/4/885643/Chup-Xquang-Tiem-Thu.jpg",
                        "https://media-cdn-v2.laodong.vn/Storage/NewsPortal/2021/3/4/885643/Chup-Xquang-Tiem-Thu.jpg",
                    ],
                    resultText: "Sieu am tong quat binh thuong.",
                    conclusionText: "Khong ghi nhan bat thuong.",
                },
            ],
        },
    ];

    for (const u of usersToEnsure) {
        const exists = await prisma.user.findUnique({
            where: { phone: u.phone },
            select: { id: true },
        });

        if (!exists) {
            await prisma.user.create({
                data: {
                    fullName: u.fullName,
                    phone: u.phone,
                    email: u.email,
                    hashPassword: u.hashPassword,
                    birthDate: u.birthDate,
                    gender: u.gender,
                    avatarUrl: u.avatarUrl,
                    province: u.province,
                    district: u.district,
                    ward: u.ward,
                    addressDetail: u.addressDetail,
                },
            });
        }
    }

    // 4) Seed user relations (grandparent - grandchild)
    const usersByPhone = await prisma.user.findMany({
        where: {
            phone: {
                in: ["0909009001", "0909009002"],
            },
        },
        select: { id: true, phone: true },
    });

    const userIdByPhone = new Map(usersByPhone.map((u) => [u.phone, u.id]));
    const grandpaId = userIdByPhone.get("0909009001");
    const grandchildId = userIdByPhone.get("0909009002");

    if (grandpaId && grandchildId) {
        await prisma.userRelation.createMany({
            data: [
                {
                    fromUserId: grandpaId,
                    toUserId: grandchildId,
                    type: "GRANDFATHER_PATERNAL",
                    note: "ong noi",
                },
                {
                    fromUserId: grandchildId,
                    toUserId: grandpaId,
                    type: "GRANDCHILD",
                    note: "chau",
                },
            ],
            skipDuplicates: true,
        });
    }

    // 5) Seed appointments
    const servicesByName = await prisma.service.findMany({
        where: {
            serviceName: {
                in: [
                    "Gói xét nghiệm Tổng quát cơ bản",
                    "Gói xét nghiệm Mỡ máu",
                    "Gói xét nghiệm Chức năng gan",
                    "Gói khám sức khỏe Trẻ em cơ bản",
                    "Gói kiểm tra Dinh dưỡng trẻ em",
                ],
            },
        },
        select: { id: true, serviceName: true },
    });

    const serviceIdByName = new Map(servicesByName.map((s) => [s.serviceName, s.id]));

    const appointmentsToEnsure = [
        // Grandpa: all statuses
        {
            phone: "0909009001",
            fullName: "Nguyen Van Ong",
            serviceName: "Gói xét nghiệm Tổng quát cơ bản",
            scheduledDate: new Date("2026-05-18T09:00:00"),
            timeSlot: "09:00 - 09:30 CA SANG",
            address: "10 Le Loi, Ben Nghe, TP. Ho Chi Minh",
            reason: "Kiem tra suc khoe tong quat",
            status: "PENDING",
        },
        {
            phone: "0909009001",
            fullName: "Nguyen Van Ong",
            serviceName: "Gói xét nghiệm Mỡ máu",
            scheduledDate: new Date("2026-05-20T10:00:00"),
            timeSlot: "10:00 - 10:30 CA SANG",
            address: "10 Le Loi, Ben Nghe, TP. Ho Chi Minh",
            reason: "Theo doi mo mau",
            status: "CONFIRMED",
        },
        {
            phone: "0909009001",
            fullName: "Nguyen Van Ong",
            serviceName: "Gói xét nghiệm Chức năng gan",
            scheduledDate: new Date("2026-05-22T11:00:00"),
            timeSlot: "11:00 - 11:30 CA SANG",
            address: "10 Le Loi, Ben Nghe, TP. Ho Chi Minh",
            reason: "Theo doi men gan",
            status: "IN_PROGRESS",
        },
        {
            phone: "0909009001",
            fullName: "Nguyen Van Ong",
            serviceName: "Gói xét nghiệm Tổng quát cơ bản",
            scheduledDate: new Date("2026-05-24T13:00:00"),
            timeSlot: "13:00 - 13:30 CA CHIEU",
            address: "10 Le Loi, Ben Nghe, TP. Ho Chi Minh",
            reason: "Tai kham",
            status: "COMPLETED",
        },
        {
            phone: "0909009001",
            fullName: "Nguyen Van Ong",
            serviceName: "Gói xét nghiệm Mỡ máu",
            scheduledDate: new Date("2026-05-26T15:00:00"),
            timeSlot: "15:00 - 15:30 CA CHIEU",
            address: "10 Le Loi, Ben Nghe, TP. Ho Chi Minh",
            reason: "Huy lich",
            status: "CANCELED",
        },
        // Grandchild: all statuses
        {
            phone: "0909009002",
            fullName: "Nguyen Van Chau",
            serviceName: "Gói khám sức khỏe Trẻ em cơ bản",
            scheduledDate: new Date("2026-05-19T08:00:00"),
            timeSlot: "08:00 - 08:30 CA SANG",
            address: "12 Nguyen Huu Canh, Binh Thanh, TP. Ho Chi Minh",
            reason: "Kham dinh ky tre em",
            status: "PENDING",
        },
        {
            phone: "0909009002",
            fullName: "Nguyen Van Chau",
            serviceName: "Gói kiểm tra Dinh dưỡng trẻ em",
            scheduledDate: new Date("2026-05-21T09:30:00"),
            timeSlot: "09:30 - 10:00 CA SANG",
            address: "12 Nguyen Huu Canh, Binh Thanh, TP. Ho Chi Minh",
            reason: "Danh gia dinh duong",
            status: "CONFIRMED",
        },
        {
            phone: "0909009002",
            fullName: "Nguyen Van Chau",
            serviceName: "Gói khám sức khỏe Trẻ em cơ bản",
            scheduledDate: new Date("2026-05-23T14:00:00"),
            timeSlot: "14:00 - 14:30 CA CHIEU",
            address: "12 Nguyen Huu Canh, Binh Thanh, TP. Ho Chi Minh",
            reason: "Kham lai",
            status: "IN_PROGRESS",
        },
        {
            phone: "0909009002",
            fullName: "Nguyen Van Chau",
            serviceName: "Gói kiểm tra Dinh dưỡng trẻ em",
            scheduledDate: new Date("2026-05-25T16:00:00"),
            timeSlot: "16:00 - 16:30 CA CHIEU",
            address: "12 Nguyen Huu Canh, Binh Thanh, TP. Ho Chi Minh",
            reason: "Theo doi can nang",
            status: "COMPLETED",
        },
        {
            phone: "0909009002",
            fullName: "Nguyen Van Chau",
            serviceName: "Gói khám sức khỏe Trẻ em cơ bản",
            scheduledDate: new Date("2026-05-27T10:30:00"),
            timeSlot: "10:30 - 11:00 CA SANG",
            address: "12 Nguyen Huu Canh, Binh Thanh, TP. Ho Chi Minh",
            reason: "Huy lich",
            status: "CANCELED",
        },
    ];

    const appointmentsData = appointmentsToEnsure
        .map((appointment) => {
            const userId = userIdByPhone.get(appointment.phone) || null;
            const serviceId = serviceIdByName.get(appointment.serviceName) || null;

            return {
                userId,
                serviceId,
                fullName: appointment.fullName,
                phone: appointment.phone,
                address: appointment.address || undefined,
                reason: appointment.reason || undefined,
                scheduledDate: appointment.scheduledDate,
                timeSlot: appointment.timeSlot,
                status: appointment.status,
            };
        })
        .filter((appointment) => appointment.serviceId);

    if (appointmentsData.length > 0) {
        await prisma.appointment.createMany({
            data: appointmentsData,
        });
    }

    // 6) Seed medical records for completed appointments
    for (const record of medicalRecordsToEnsure) {
        const existingRecord = await prisma.medicalRecord.findUnique({
            where: { sid: record.sid },
            select: { id: true },
        });

        if (existingRecord) continue;

        const appointment = await prisma.appointment.findFirst({
            where: {
                phone: record.appointment.phone,
                status: "COMPLETED",
                scheduledDate: record.appointment.scheduledDate,
                service: { serviceName: record.appointment.serviceName },
            },
            select: { id: true, userId: true, scheduledDate: true },
        });

        if (!appointment) continue;

        let resolvedUserId = appointment.userId;
        if (!resolvedUserId && record.userPhone) {
            const user = await prisma.user.findUnique({
                where: { phone: record.userPhone },
                select: { id: true },
            });
            resolvedUserId = user?.id;
        }

        if (!resolvedUserId) continue;

        await prisma.medicalRecord.create({
            data: {
                medicalRecordName: record.medicalRecordName,
                sid: record.sid,
                visitDate: appointment.scheduledDate,
                note: record.note,
                userId: resolvedUserId,
                appointmentId: appointment.id,
                labResults: Array.isArray(record.labResults)
                    ? {
                          create: record.labResults.map((lab) => ({
                              testName: lab.testName,
                              resultValue: lab.resultValue,
                              normalRange: lab.normalRange,
                              unit: lab.unit,
                          })),
                      }
                    : undefined,
                imagingResults: Array.isArray(record.imagingResults)
                    ? {
                          create: record.imagingResults.map((img) => ({
                              imageUrls: img.imageUrls,
                              resultText: img.resultText,
                              conclusionText: img.conclusionText,
                          })),
                      }
                    : undefined,
            },
        });
    }

    console.log("Seed done", {
        bannerCount: await prisma.banner.count(),
        serviceCount: await prisma.service.count(),
        userCount: await prisma.user.count(),
        medicalRecordCount: await prisma.medicalRecord.count(),
        labResultCount: await prisma.labResult.count(),
        imagingResultCount: await prisma.imagingResult.count(),
    });

    // 7) Seed admin and doctors
    const doctorsToEnsure = [
        {
            fullName: "BS. Nguyễn Văn Minh",
            phone: "0909001001",
            email: "minh.doctor@example.com",
            specialization: "Chuyên khoa Nội",
            role: "DOCTOR",
        },
        {
            fullName: "BS. Trần Thị Hương",
            phone: "0909001002",
            email: "huong.doctor@example.com",
            specialization: "Chuyên khoa Sản Phụ khoa",
            role: "DOCTOR",
        },
        {
            fullName: "BS. Đặng Minh Tuấn",
            phone: "0909001003",
            email: "tuan.doctor@example.com",
            specialization: "Chuyên khoa Nhi",
            role: "DOCTOR",
        },
        {
            fullName: "BS. Vũ Thị Lan",
            phone: "0909001004",
            email: "lan.doctor@example.com",
            specialization: "Chuyên khoa Tim mạch",
            role: "DOCTOR",
        },
        {
            fullName: "BS. Hoàng Văn Khánh",
            phone: "0909001005",
            email: "khanh.doctor@example.com",
            specialization: "Chuyên khoa Ung bướu",
            role: "DOCTOR",
        },
    ];

    const adminToEnsure = {
        fullName: "Admin System",
        phone: "0909000999",
        email: "admin@example.com",
        specialization: null,
        role: "ADMIN",
    };

    // Create admin if not exists
    const existingAdmin = await prisma.user.findUnique({
        where: { phone: adminToEnsure.phone },
    });

    if (!existingAdmin) {
        await prisma.user.create({
            data: {
                fullName: adminToEnsure.fullName,
                phone: adminToEnsure.phone,
                email: adminToEnsure.email,
                hashPassword: hashPassword("admin123"),
                role: "ADMIN",
            },
        });
        console.log("Admin created:", adminToEnsure.fullName);
    }

    // Create doctors if not exist
    for (const doctor of doctorsToEnsure) {
        const existing = await prisma.user.findUnique({
            where: { phone: doctor.phone },
        });

        if (!existing) {
            await prisma.user.create({
                data: {
                    fullName: doctor.fullName,
                    phone: doctor.phone,
                    email: doctor.email,
                    hashPassword: hashPassword("doctor123"),
                    specialization: doctor.specialization,
                    role: "DOCTOR",
                },
            });
            console.log("Doctor created:", doctor.fullName);
        }
    }

    // Assign services to doctors
    const doctorPhones = doctorsToEnsure.map((d) => d.phone);
    const doctors = await prisma.user.findMany({
        where: { phone: { in: doctorPhones } },
        select: { id: true, fullName: true },
    });

    const services = await prisma.service.findMany({
        select: { id: true, serviceName: true },
    });

    // Assign each doctor to a few services
    const serviceIds = services.map((s) => s.id);
    for (let i = 0; i < doctors.length; i++) {
        const doctor = doctors[i];
        // Assign 3-5 random services to each doctor
        const assignCount = Math.min(3 + i, serviceIds.length);
        const assignedServiceIds = serviceIds.slice(i * 2, i * 2 + assignCount);

        for (const serviceId of assignedServiceIds) {
            const existing = await prisma.doctorService.findUnique({
                where: { doctorId_serviceId: { doctorId: doctor.id, serviceId } },
            });

            if (!existing) {
                await prisma.doctorService.create({
                    data: {
                        doctorId: doctor.id,
                        serviceId,
                    },
                });
            }
        }
        console.log(`Services assigned to doctor ${doctor.fullName}`);
    }

    console.log("Doctor seed done");
}

main()
    .catch((e) => {
        console.error("Seed failed:", e);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
