// Import các thư viện cần thiết
import com.google.android.material.bottomsheet.BottomSheetDialog
import android.widget.RadioButton
import android.widget.Toast

// ... trong class AppointmentDetailActivity ...

private var currentAppointment: Appointments? = null // Lưu lại item hiện tại để lấy thông tin

private fun setupAction() {
    binding.btnBack.setOnClickListener { finish() }
    binding.btnCancel.setOnClickListener {
        currentAppointment?.let { showCancelBottomSheet(it) }
    }
}

// Cập nhật lại observeData để gán currentAppointment
private fun observeData() {
    val appointmentId = intent.getStringExtra("APPOINTMENT_ID") ?: return
    val userId = sessionManager.getUserId()
    viewModel.startPolling(userId)

    lifecycleScope.launch {
        viewModel.appointmentList.collectLatest { list ->
            val item = list.find { it.id == appointmentId }
            item?.let {
                currentAppointment = it // Gán ở đây
                bindData(it)
            }
        }
    }
}

private fun showCancelBottomSheet(item: Appointments) {
    val dialog = BottomSheetDialog(this)
    val view = layoutInflater.inflate(R.layout.layout_bottom_sheet_cancel, null)
    dialog.setContentView(view)

    val tvWarning = view.findViewById<TextView>(R.id.tvWarning)
    val rgReasons = view.findViewById<RadioGroup>(R.id.rgReasons)
    val btnConfirm = view.findViewById<Button>(R.id.btnConfirm)
    val btnExit = view.findViewById<Button>(R.id.btnExit)
    val btnClose = view.findViewById<ImageButton>(R.id.btnClose)

    // Hiển thị thông tin lịch hẹn vào câu cảnh báo
    tvWarning.text = "Lịch hẹn của bạn diễn ra lúc ${item.time} ngày ${item.day}/${item.month}. Bạn chắc chắn muốn hủy lịch hẹn này?"

    btnClose.setOnClickListener { dialog.dismiss() }
    btnExit.setOnClickListener { dialog.dismiss() }

    btnConfirm.setOnClickListener {
        val selectedId = rgReasons.checkedRadioButtonId
        if (selectedId == -1) {
            Toast.makeText(this, "Vui lòng chọn lý do hủy", Toast.LENGTH_SHORT).show()
            return@setOnClickListener
        }

        val radioButton = view.findViewById<RadioButton>(selectedId)
        val reason = radioButton.text.toString()

        // Gọi ViewModel xử lý
        viewModel.cancelAppointment(item.id.toInt(), reason)
        
        dialog.dismiss()
        Toast.makeText(this, "Đang xử lý yêu cầu hủy...", Toast.LENGTH_SHORT).show()
        // Sau khi hủy thành công, Polling sẽ tự động cập nhật UI vì status đổi thành "Đã hủy"
    }

    dialog.show()
}


{
  "status": "ok",
  "data": [
    {
      "id": 21,
      "serviceName": "Gói kiểm tra Sức khỏe định kỳ doanh nghiệp",
      "currentPrice": "790000",
      "oldPrice": "1100000",
      "discount": "28%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED",
        "MOST_BOOKED"
      ],
      "category": "GENERAL_HEALTH",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói khám phù hợp cho người đi làm hoặc doanh nghiệp cần kiểm tra sức khỏe định kỳ cho nhân sự.",
      "createdAt": "2026-05-27T18:34:25.380Z",
      "updatedAt": "2026-05-27T18:34:25.380Z"
    },
    {
      "id": 20,
      "serviceName": "Gói xét nghiệm Tổng quát ưu đãi",
      "currentPrice": "199000",
      "oldPrice": "550000",
      "discount": "64%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FREE_DISCOUNT",
        "MOST_BOOKED"
      ],
      "category": "GENERAL_HEALTH",
      "methods": [
        "AT_HOME"
      ],
      "gender": "ALL",
      "ageRange": "Từ 16 tuổi",
      "description": "Gói xét nghiệm ưu đãi giúp người dùng kiểm tra nhanh một số chỉ số sức khỏe quan trọng với chi phí tiết kiệm.",
      "createdAt": "2026-05-27T18:34:25.374Z",
      "updatedAt": "2026-05-27T18:34:25.374Z"
    },
    {
      "id": 19,
      "serviceName": "Gói tư vấn Sức khỏe theo BHYT",
      "currentPrice": "99000",
      "oldPrice": "250000",
      "discount": "60%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FREE_DISCOUNT",
        "TOP_SEARCHED"
      ],
      "category": "HEALTH_INSURANCE",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Tất cả",
      "description": "Gói tư vấn hỗ trợ người bệnh hiểu rõ quyền lợi, quy trình khám và lựa chọn dịch vụ phù hợp với bảo hiểm y tế.",
      "createdAt": "2026-05-27T18:34:25.369Z",
      "updatedAt": "2026-05-27T18:34:25.369Z"
    },
    {
      "id": 18,
      "serviceName": "Gói khám Bảo hiểm y tế tổng quát",
      "currentPrice": "0",
      "oldPrice": "350000",
      "discount": "Miễn phí",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FREE_DISCOUNT"
      ],
      "category": "HEALTH_INSURANCE",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Theo điều kiện BHYT",
      "description": "Gói hỗ trợ người dùng đặt lịch khám theo bảo hiểm y tế, phù hợp với nhu cầu khám ban đầu tại cơ sở y tế.",
      "createdAt": "2026-05-27T18:34:25.365Z",
      "updatedAt": "2026-05-27T18:34:25.365Z"
    },
    {
      "id": 17,
      "serviceName": "Gói kiểm tra Dinh dưỡng trẻ em",
      "currentPrice": "520000",
      "oldPrice": "750000",
      "discount": "31%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED"
      ],
      "category": "CHILDREN",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 1 đến 12 tuổi",
      "description": "Gói kiểm tra hỗ trợ đánh giá tình trạng dinh dưỡng, thiếu máu và một số vi chất cần thiết ở trẻ.",
      "createdAt": "2026-05-27T18:34:25.361Z",
      "updatedAt": "2026-05-27T18:34:25.361Z"
    },
    {
      "id": 16,
      "serviceName": "Gói khám sức khỏe Trẻ em cơ bản",
      "currentPrice": "390000",
      "oldPrice": "550000",
      "discount": "29%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "MOST_BOOKED",
        "FREE_DISCOUNT"
      ],
      "category": "CHILDREN",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 2 đến 12 tuổi",
      "description": "Gói khám giúp phụ huynh theo dõi sức khỏe định kỳ cho trẻ, bao gồm khám tổng quát và một số xét nghiệm cơ bản.",
      "createdAt": "2026-05-27T18:34:25.356Z",
      "updatedAt": "2026-05-27T18:34:25.356Z"
    },
    {
      "id": 15,
      "serviceName": "Gói xét nghiệm Thai kỳ cơ bản",
      "currentPrice": "890000",
      "oldPrice": "1250000",
      "discount": "29%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED"
      ],
      "category": "OBSTETRICS",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "FEMALE",
      "ageRange": "Phụ nữ mang thai",
      "description": "Gói xét nghiệm theo dõi sức khỏe thai kỳ, hỗ trợ phát hiện sớm một số bất thường trong quá trình mang thai.",
      "createdAt": "2026-05-27T18:34:25.352Z",
      "updatedAt": "2026-05-27T18:34:25.352Z"
    },
    {
      "id": 14,
      "serviceName": "Gói khám Sản khoa lần đầu",
      "currentPrice": "650000",
      "oldPrice": "900000",
      "discount": "28%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "MOST_BOOKED"
      ],
      "category": "OBSTETRICS",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "FEMALE",
      "ageRange": "Phụ nữ mang thai",
      "description": "Gói khám hỗ trợ đánh giá sức khỏe mẹ và thai trong lần khám thai đầu tiên.",
      "createdAt": "2026-05-27T18:34:25.347Z",
      "updatedAt": "2026-05-27T18:34:25.347Z"
    },
    {
      "id": 13,
      "serviceName": "Gói tầm soát Ung thư nữ",
      "currentPrice": "1790000",
      "oldPrice": "2400000",
      "discount": "25%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED"
      ],
      "category": "CANCER_SCREENING",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "FEMALE",
      "ageRange": "Từ 25 tuổi",
      "description": "Gói tầm soát dành cho nữ giới, hỗ trợ phát hiện sớm một số nguy cơ ung thư thường gặp.",
      "createdAt": "2026-05-27T18:34:25.343Z",
      "updatedAt": "2026-05-27T18:34:25.343Z"
    },
    {
      "id": 12,
      "serviceName": "Gói tầm soát Ung thư cơ bản",
      "currentPrice": "1490000",
      "oldPrice": "2100000",
      "discount": "29%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "TOP_SEARCHED",
        "FEATURED"
      ],
      "category": "CANCER_SCREENING",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 30 tuổi",
      "description": "Gói xét nghiệm hỗ trợ tầm soát sớm một số dấu ấn ung thư thường gặp.",
      "createdAt": "2026-05-27T18:34:25.339Z",
      "updatedAt": "2026-05-27T18:34:25.339Z"
    },
    {
      "id": 11,
      "serviceName": "Gói khám Tiền hôn nhân nâng cao",
      "currentPrice": "1890000",
      "oldPrice": "2500000",
      "discount": "24%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED"
      ],
      "category": "PRE_MARRIAGE",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói kiểm tra nâng cao cho cặp đôi trước hôn nhân, bao gồm sức khỏe tổng quát, truyền nhiễm và một số xét nghiệm sinh sản.",
      "createdAt": "2026-05-27T18:34:25.334Z",
      "updatedAt": "2026-05-27T18:34:25.334Z"
    },
    {
      "id": 10,
      "serviceName": "Gói khám Tiền hôn nhân cơ bản",
      "currentPrice": "1190000",
      "oldPrice": "1600000",
      "discount": "26%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED",
        "TOP_SEARCHED"
      ],
      "category": "PRE_MARRIAGE",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói khám giúp các cặp đôi kiểm tra sức khỏe tổng quát, bệnh truyền nhiễm và các yếu tố liên quan trước hôn nhân.",
      "createdAt": "2026-05-27T18:34:25.330Z",
      "updatedAt": "2026-05-27T18:34:25.330Z"
    },
    {
      "id": 9,
      "serviceName": "Gói khám Nam khoa chuyên sâu",
      "currentPrice": "1250000",
      "oldPrice": "1700000",
      "discount": "26%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED"
      ],
      "category": "STD_MALE",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "MALE",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói khám chuyên sâu hỗ trợ đánh giá sức khỏe sinh sản nam giới và một số chỉ số nội tiết liên quan.",
      "createdAt": "2026-05-27T18:34:25.326Z",
      "updatedAt": "2026-05-27T18:34:25.326Z"
    },
    {
      "id": 8,
      "serviceName": "Gói xét nghiệm Lây truyền tình dục Nam khoa",
      "currentPrice": "990000",
      "oldPrice": "1350000",
      "discount": "27%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "MOST_BOOKED",
        "TOP_SEARCHED"
      ],
      "category": "STD_MALE",
      "methods": [
        "AT_HOSPITAL"
      ],
      "gender": "MALE",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói xét nghiệm dành cho nam giới có nhu cầu kiểm tra các bệnh lây truyền qua đường tình dục và sức khỏe nam khoa.",
      "createdAt": "2026-05-27T18:34:25.322Z",
      "updatedAt": "2026-05-27T18:34:25.322Z"
    },
    {
      "id": 7,
      "serviceName": "Gói xét nghiệm Bệnh lây truyền cơ bản",
      "currentPrice": "690000",
      "oldPrice": "950000",
      "discount": "27%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "TOP_SEARCHED"
      ],
      "category": "INFECTIOUS_DISEASE",
      "methods": [
        "AT_HOME",
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 16 tuổi",
      "description": "Gói xét nghiệm hỗ trợ phát hiện một số bệnh lây truyền phổ biến qua máu và tiếp xúc nguy cơ.",
      "createdAt": "2026-05-27T18:34:25.318Z",
      "updatedAt": "2026-05-27T18:34:25.318Z"
    },
    {
      "id": 6,
      "serviceName": "Gói xét nghiệm Viêm gan B",
      "currentPrice": "490000",
      "oldPrice": "700000",
      "discount": "30%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "TOP_SEARCHED",
        "FEATURED"
      ],
      "category": "HEPATITIS_B",
      "methods": [
        "AT_HOME",
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Tất cả",
      "description": "Gói xét nghiệm hỗ trợ phát hiện tình trạng nhiễm virus viêm gan B và đánh giá miễn dịch sau tiêm phòng.",
      "createdAt": "2026-05-27T18:34:25.314Z",
      "updatedAt": "2026-05-27T18:34:25.314Z"
    },
    {
      "id": 5,
      "serviceName": "Gói xét nghiệm Chức năng gan",
      "currentPrice": "420000",
      "oldPrice": "600000",
      "discount": "30%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED"
      ],
      "category": "HEPATITIS_B",
      "methods": [
        "AT_HOME",
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Tất cả",
      "description": "Gói xét nghiệm đánh giá chức năng gan, phù hợp với người thường xuyên sử dụng rượu bia, thuốc điều trị hoặc có tiền sử bệnh gan.",
      "createdAt": "2026-05-27T18:34:25.310Z",
      "updatedAt": "2026-05-27T18:34:25.310Z"
    },
    {
      "id": 4,
      "serviceName": "Gói tầm soát Tiểu đường",
      "currentPrice": "359000",
      "oldPrice": "500000",
      "discount": "28%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "TOP_SEARCHED"
      ],
      "category": "GENERAL_HEALTH",
      "methods": [
        "AT_HOME",
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói xét nghiệm giúp đánh giá nguy cơ rối loạn đường huyết và theo dõi tình trạng tiểu đường.",
      "createdAt": "2026-05-27T18:34:25.305Z",
      "updatedAt": "2026-05-27T18:34:25.305Z"
    },
    {
      "id": 3,
      "serviceName": "Gói xét nghiệm Mỡ máu",
      "currentPrice": "299000",
      "oldPrice": "420000",
      "discount": "29%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "MOST_BOOKED"
      ],
      "category": "GENERAL_HEALTH",
      "methods": [
        "AT_HOME"
      ],
      "gender": "ALL",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói xét nghiệm hỗ trợ đánh giá rối loạn mỡ máu và nguy cơ bệnh lý tim mạch.",
      "createdAt": "2026-05-27T18:34:25.300Z",
      "updatedAt": "2026-05-27T18:34:25.300Z"
    },
    {
      "id": 2,
      "serviceName": "Gói xét nghiệm Tổng quát nâng cao",
      "currentPrice": "890000",
      "oldPrice": "1200000",
      "discount": "25%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "FEATURED",
        "TOP_SEARCHED"
      ],
      "category": "GENERAL_HEALTH",
      "methods": [
        "AT_HOME",
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 18 tuổi",
      "description": "Gói kiểm tra sức khỏe nâng cao, phù hợp với người muốn theo dõi định kỳ các chỉ số quan trọng về gan, thận, mỡ máu, đường huyết và nước tiểu.",
      "createdAt": "2026-05-27T18:34:25.296Z",
      "updatedAt": "2026-05-27T18:34:25.296Z"
    },
    {
      "id": 1,
      "serviceName": "Gói xét nghiệm Tổng quát cơ bản",
      "currentPrice": "555000",
      "oldPrice": "750000",
      "discount": "26%",
      "imageUrl": "https://res.cloudinary.com/dk0tavmu2/image/upload/v1777662852/dichvu_yte_vwxv3q.png",
      "tags": [
        "MOST_BOOKED",
        "FEATURED"
      ],
      "category": "GENERAL_HEALTH",
      "methods": [
        "AT_HOME",
        "AT_HOSPITAL"
      ],
      "gender": "ALL",
      "ageRange": "Từ 16 tuổi",
      "description": "Gói xét nghiệm giúp đánh giá tình trạng sức khỏe tổng quát, kiểm tra các chỉ số cơ bản về máu, gan, thận, đường huyết và mỡ máu.",
      "createdAt": "2026-05-27T18:34:25.287Z",
      "updatedAt": "2026-05-27T18:34:25.287Z"
    }
  ]
}
đây là danh sách các dịch vụ của tôi đã tạo ra, bây giờ tôi muốn tạo ra danh sách bác sĩ cho những dịch vụ đó, 1 bác sĩ có thể nhiều dịch vụ
- sửa phần db user thêm role: [admin full quyền, user, bác sĩ]
Khi lịch khám ở trạng thái IN PROGRESS thì admin có thể chọn bác sĩ để khám, lịch khám sẽ thêm vào danh sách chờ
Để thay đổi thì ta chỉ cần giữ chuột vào ở 
tên bệnh nhân mong muốn & kéo thả đến vị trí mới. 
Nếu bệnh nhận không có mặt bác sĩ có thể hủy lịch khám và lịch của bệnh nhân bị đẩy xuống
Bác sĩ có thể xem lịch khám hôm nay của mình là gì, bác sĩ bắt đầu thì sẽ có thể điền bệnh án, phác đồ điều trị, đơn thuốc. ví dụ
1. Mẫu bệnh án
{
  "id": 1,
  "userId": 2,
  "doctorName": "BS. Nguyễn Văn Minh",
  "serviceName": "Khám tổng quát",
  "symptoms": [
    "Đau họng",
    "Ho nhẹ",
    "Sốt nhẹ",
    "Mệt mỏi"
  ],
  "clinicalNote": "Bệnh nhân tỉnh táo, họng đỏ, amidan không có mủ, phổi không nghe ran bất thường.",
  abResults     LabResult[]
  imagingResults ImagingResult[]
  "conclusion": "Tình trạng phù hợp với viêm họng cấp mức độ nhẹ. Theo dõi thêm nếu sốt cao hoặc khó thở.",
  "createdAt": "2026-06-08T09:00:00.000Z"
}
2. Mẫu phác đồ điều trị
{
  "id": 1,
  "medicalRecordId": 1,
  "title": "Phác đồ điều trị viêm họng cấp",
  "treatmentGoal": "Giảm đau họng, giảm ho, hạ sốt nếu có và theo dõi diễn tiến bệnh.",
  "instructions": [
    "Nghỉ ngơi đầy đủ.",
    "Uống nhiều nước ấm.",
    "Súc miệng bằng nước muối sinh lý.",
    "Tránh đồ uống lạnh, khói thuốc và thức ăn cay nóng.",
    "Tái khám nếu sốt cao kéo dài, khó thở hoặc đau họng nặng hơn."
  ],
  "followUpDate": "2026-06-11T09:00:00.000Z",
  "doctorNote": "Theo dõi trong 3 ngày. Nếu triệu chứng không cải thiện, cần tái khám để đánh giá thêm."
}
3. Mẫu đơn thuốc
{
  "id": 1,
  "medicalRecordId": 1,
  "prescribedBy": "BS. Nguyễn Văn Minh",
  "prescriptionDate": "2026-06-08T09:15:00.000Z",
  "medicines": [
    {
      "medicineName": "Paracetamol",
      "usage": "Dùng khi sốt hoặc đau theo hướng dẫn của bác sĩ",
      "quantity": "Theo đơn",
      "note": "Không tự ý dùng quá liều khuyến cáo."
    },
    {
      "medicineName": "Dung dịch nước muối sinh lý",
      "usage": "Súc họng",
      "quantity": "Theo nhu cầu",
      "note": "Dùng để vệ sinh họng, không thay thế thuốc điều trị."
    },
    {
      "medicineName": "Thuốc giảm ho/thảo dược hỗ trợ",
      "usage": "Dùng khi ho nhiều theo hướng dẫn",
      "quantity": "Theo đơn",
      "note": "Ngưng dùng và liên hệ bác sĩ nếu có dấu hiệu bất thường."
    }
  ],
  "generalAdvice": "Bệnh nhân dùng thuốc theo đúng hướng dẫn của bác sĩ, không tự ý mua thêm thuốc hoặc thay đổi liều."

Khi bác sĩ nhấn xác nhận hoàn thành dữ liệu thì admin nhận được, admin xác nhận hoàn thành







