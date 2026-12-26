// Source of truth for documentation; mirrors routes/controllers without changing API contracts.
const str = (extra = {}) => ({ type: 'string', ...extra });
const num = (extra = {}) => ({ type: 'number', ...extra });
const integer = (min, max) => ({ type: 'integer', minimum: min, maximum: max });
const obj = (properties, required = []) => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const arr = (items) => ({ type: 'array', items });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const id = str({ pattern: '^[a-fA-F0-9]{24}$', example: '507f1f77bcf86cd799439011' });
const date = str({ format: 'date-time' });
const money = num({ minimum: 0.01, maximum: Number.MAX_SAFE_INTEGER });
const type = str({ enum: ['income', 'expense'] });
const name = str({ minLength: 1, maxLength: 100 });
const email = str({ format: 'email', example: 'demo@example.test' });
const password = str({ format: 'password', minLength: 6, writeOnly: true, description: 'Nhập mật khẩu của tài khoản demo do bạn tạo. Không dùng mật khẩu thật trong tài liệu.' });
const bool = { type: 'boolean' };
const user = obj({ id, name, email, role: str({ enum: ['user', 'admin'] }), isActive: bool, createdAt: date, avatar: str({ nullable: true }), provider: str({ enum: ['local','google'] }) });
const category = obj({ id, name, type, user: id, createdAt: date, updatedAt: date, transactionCount: integer(0, Number.MAX_SAFE_INTEGER) });
const transactionFields = { amount: money, type, category: id, date, note: str({ maxLength: 500 }) };
const goalFields = { name, description: str({ maxLength: 500 }), targetAmount: money, currentAmount: num({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER }), deadline: { ...date, nullable: true }, priority: bool };
const schemas = {
  Error: obj({ success: { type: 'boolean', enum: [false] }, message: str() }, ['success','message']),
  User: user, Category: category,
  Transaction: obj({ ...transactionFields, id, user: id, createdAt: date, category: { ...obj({ id, name, type }), nullable: true } }),
  Funding: obj({ _id: id, amount: money, date, note: str(), createdAt: date }),
  Goal: obj({ ...goalFields, _id: id, user: id, status: str({ enum: ['active','completed'] }), completedAt: { ...date, nullable: true }, fundingHistory: arr(ref('Funding')), createdAt: date, updatedAt: date }),
  Budget: obj({ _id: id, userId: id, categoryId: { ...id, nullable: true }, amountLimit: money, month: integer(1,12), year: integer(1900,9999), createdAt: date, updatedAt: date }),
  BudgetSummary: obj({ _id: id, userId: id, categoryId: { ...id, nullable: true }, amountLimit: money, month: integer(1,12), year: integer(1900,9999), categoryName: str(), totalSpent: num(), remaining: num() }),
  Register: obj({ name, email, password }, ['name','email','password']),
  Login: obj({ email, password: { ...password, minLength: 1 }, rememberMe: bool }, ['email','password']),
  ProfileUpdate: obj({ name, email, currentPassword: { ...password, minLength: 1 }, newPassword: password }),
  CategoryCreate: obj({ name, type }, ['name','type']), CategoryUpdate: obj({ name, type }),
  TransactionCreate: obj(transactionFields, ['amount','type','category','date']), TransactionUpdate: obj(transactionFields),
  BudgetSave: obj({ categoryId: { ...id, nullable: true }, amountLimit: money, month: integer(1,12), year: integer(1900,9999) }, ['amountLimit','month','year']),
  GoalCreate: obj(goalFields, ['name','targetAmount']), GoalUpdate: obj(goalFields),
  AddFunds: obj({ amount: money, date, note: str({ maxLength:500 }) }, ['amount','date']),
  UndoFunds: obj({ fundingId:id }, ['fundingId']),
  AdminCreate: obj({ name,email,password,role:user.properties.role,isActive:bool }, ['name','email','password']),
  AdminUpdate: obj({ name,email,role:user.properties.role,isActive:bool }),
  StatusUpdate: obj({ isActive:bool }, ['isActive']),
  GoogleCredential: obj({ credential: str({ maxLength:16384, writeOnly:true, description:'ID token thật do Google Identity Services trả về; không phải access token hay JWT của ứng dụng.' }), rememberMe: bool }, ['credential']),
};
const q = (name, schema, description) => ({ name, in:'query', required:false, schema, description });
const periods = [q('month',integer(1,12),'Tháng'),q('year',integer(1900,9999),'Năm')];
const errors = {400:'Dữ liệu không hợp lệ hoặc ràng buộc nghiệp vụ',401:'Thiếu JWT, JWT hết hạn hoặc thông tin đăng nhập sai',403:'Tài khoản bị khóa hoặc không đủ quyền',404:'Không tìm thấy tài nguyên của người dùng',409:'Xung đột cập nhật; tải lại dữ liệu trước khi thử lại',429:'Thao tác quá nhiều lần',500:'Lỗi máy chủ',503:'Dịch vụ cần thiết chưa được cấu hình hoặc tạm thời không khả dụng'};
export const operations = [];
function add(method,path,tag,summary,{body,example,data=obj({}),status=200,publicAccess=false,query=[],codes=[],description='',capture}={}) {
  const parameters = [...(path.includes('{id}') ? [{name:'id',in:'path',required:true,schema:id,description:'ID MongoDB của tài nguyên'}] : []),...query];
  const responseSchema = obj({success:{type:'boolean',enum:[true]},message:str(),data},['success']);
  const responses = { [status]: {description:summary,content:{'application/json':{schema:responseSchema}}} };
  for(const code of new Set([...codes,...(!publicAccess ? [401,403] : []),500])) responses[code]={description:errors[code],content:{'application/json':{schema:ref('Error'),example:{success:false,message:errors[code]}}}};
  const operation={ tags:[tag],summary,description:description || summary,operationId:`${method}_${path.replace(/[^a-zA-Z0-9]/g,'_')}`,security:publicAccess?[]:[{bearerAuth:[]}],...(parameters.length?{parameters}:{}),...(body?{requestBody:{required:true,content:{'application/json':{schema:ref(body),...(example?{example}:{})}}}}:{}),responses };
  operations.push({method,path,tag,summary,operation,status,body,example,publicAccess,capture});
}
const authData=obj({user:ref('User'),token:str({description:'JWT do máy chủ cấp; không có token mẫu thật'})});
schemas.ProfileUpdate = obj({ name, email, currentPassword: password, newPassword: { ...password, minLength: 8 }, birthday: str({format:'date'}), phone: str({maxLength:25}), address: str({maxLength:300}), occupation: str({maxLength:100}), estimatedIncome: num({minimum:0,nullable:true}), avatar: str({nullable:true,description:'Ảnh PNG data URL tối đa 256×256, 1 MB; giao diện tự chuyển JPEG/WebP sang PNG.'}) });
schemas.PasswordResetRequest = obj({ email }, ['email']);
schemas.PasswordResetVerify = obj({ challengeId: str(), code: str({pattern:'^[0-9]{6}$',writeOnly:true}) }, ['challengeId','code']);
schemas.PasswordResetComplete = obj({ resetToken: str({writeOnly:true}), newPassword: {...password,minLength:8}, confirmPassword: {...password,minLength:8} }, ['resetToken','newPassword','confirmPassword']);
schemas.EmailChangeRequest = obj({ email }, ['email']);
schemas.EmailChangeVerify = obj({ challengeId:str(), oldCode:str({writeOnly:true}), newCode:str({writeOnly:true}) }, ['challengeId','oldCode','newCode']);
add('get','/health','Hệ thống','Kiểm tra backend',{publicAccess:true});
add('post','/auth/register','Xác thực','Đăng ký tài khoản User',{publicAccess:true,body:'Register',status:201,data:authData,codes:[400],capture:'auth',description:'Tạo User mới; role do server ấn định. Mật khẩu được băm qua User model.'});
add('post','/auth/login','Xác thực','Đăng nhập email/mật khẩu',{publicAccess:true,body:'Login',data:authData,codes:[400,401,403],capture:'auth'});
add('post','/auth/google','Xác thực','Đăng nhập hoặc đăng ký Google',{publicAccess:true,body:'GoogleCredential',data:authData,codes:[400,401,403,409,503],capture:'auth',description:'Backend xác minh ID token với Google. Gmail/Workspace có thể liên kết local; email bên thứ ba trùng local bị từ chối. Không hỗ trợ Admin qua endpoint này.'});
add('post','/auth/password-resets','Xác thực','Yêu cầu OTP khôi phục',{publicAccess:true,body:'PasswordResetRequest',example:{email:'demo@example.test'},codes:[400,503],description:'Phản hồi chung cho email có hoặc không có tài khoản. OTP 5 phút; gửi lại sau 60 giây. Cần SMTP và Nodemailer.'});
add('post','/auth/password-resets/verify','Xác thực','Xác minh OTP khôi phục',{publicAccess:true,body:'PasswordResetVerify',example:{challengeId:'<id>',code:'000000'},codes:[400]});
add('post','/auth/password-resets/complete','Xác thực','Đặt lại mật khẩu',{publicAccess:true,body:'PasswordResetComplete',example:{resetToken:'<token>',newPassword:'<mật khẩu mới>',confirmPassword:'<mật khẩu mới>'},codes:[400]});
add('post','/auth/refresh','Xác thực','Làm mới access token',{publicAccess:true,codes:[401],description:'Refresh cookie HttpOnly, xoay token một lần; cookie phiên hoặc 30 ngày tùy lựa chọn ghi nhớ.'});
add('post','/auth/logout','Xác thực','Thu hồi phiên hiện tại',{publicAccess:true,description:'Thu hồi refresh cookie và phiên tương ứng, kể cả khi access token đã hết hạn.'});
add('post','/auth/email-changes','Xác thực','Yêu cầu xác minh email mới',{body:'EmailChangeRequest',example:{email:'new@example.test'},codes:[400,409,503],description:'Cần mã từ cả email hiện tại và email mới. Không đổi email ngay.'});
add('post','/auth/email-changes/verify','Xác thực','Xác minh cả hai email',{body:'EmailChangeVerify',example:{challengeId:'<id>',oldCode:'000000',newCode:'000000'},data:authData,codes:[400,409]});
add('get','/auth/profile','Xác thực','Hồ sơ tài khoản hiện tại',{data:obj({user:ref('User')})});
add('put','/auth/profile','Xác thực','Cập nhật hồ sơ hoặc mật khẩu',{body:'ProfileUpdate',example:{name:'Người dùng demo'},data:obj({user:ref('User'),token:str()}),codes:[400,404,409,503],description:'Email mới chỉ được áp dụng sau xác minh cả hai hộp thư. Đổi mật khẩu yêu cầu mật khẩu hiện tại, thu hồi phiên cũ và trả access token mới. Google-only quản lý mật khẩu qua Google.'});
add('get','/categories','Danh mục','Danh sách danh mục của tôi',{query:[q('type',type,'Lọc income hoặc expense')],data:obj({categories:arr(ref('Category'))})});
add('post','/categories','Danh mục','Tạo danh mục',{body:'CategoryCreate',example:{name:'Ăn uống demo',type:'expense'},status:201,data:obj({category:ref('Category')}),codes:[400],capture:'category'});
add('put','/categories/{id}','Danh mục','Cập nhật danh mục',{body:'CategoryUpdate',example:{name:'Ăn uống cập nhật'},data:obj({category:ref('Category')}),codes:[400,404],description:'Không đổi loại nếu đang có giao dịch/ngân sách liên kết.'});
add('delete','/categories/{id}','Danh mục','Xóa danh mục',{data:obj({id}),codes:[400,404],description:'Xóa danh mục thuộc tài khoản. Bị từ chối nếu còn giao dịch hoặc ngân sách liên kết.'});
add('get','/transactions','Giao dịch','Danh sách giao dịch của tôi',{query:[q('type',type,'Loại giao dịch'),q('category',id,'ID danh mục'),...periods,q('startDate',date,'Ngày bắt đầu, bao gồm'),q('endDate',date,'Ngày kết thúc, bao gồm')],data:obj({transactions:arr(ref('Transaction'))}),codes:[400],description:'month/year phải đi cùng và ưu tiên hơn startDate/endDate. Mặc định sắp xếp date giảm dần, rồi createdAt giảm dần. Chưa hỗ trợ search/page/limit/sort ở server; frontend tự xử lý.'});
add('post','/transactions','Giao dịch','Tạo giao dịch',{body:'TransactionCreate',example:{amount:50000,type:'expense',category:'507f1f77bcf86cd799439011',date:'2026-11-14T05:00:00.000Z',note:'Bữa trưa demo'},data:obj({transaction:ref('Transaction')}),status:201,codes:[400,404],capture:'transaction'});
add('get','/transactions/{id}','Giao dịch','Chi tiết giao dịch',{data:obj({transaction:ref('Transaction')}),codes:[400,404]});
add('put','/transactions/{id}','Giao dịch','Cập nhật giao dịch',{body:'TransactionUpdate',example:{amount:60000,note:'Điều chỉnh bữa trưa'},data:obj({transaction:ref('Transaction')}),codes:[400,404],description:'Cập nhật từng trường; danh mục phải thuộc user và cùng loại giao dịch.'});
add('delete','/transactions/{id}','Giao dịch','Xóa giao dịch',{data:obj({id}),codes:[400,404],description:'Xóa vĩnh viễn giao dịch của người dùng; ảnh hưởng tổng thu/chi, báo cáo và số đã chi trong ngân sách.'});
add('get','/budgets','Ngân sách','Danh sách ngân sách theo kỳ',{query:periods,data:arr(ref('BudgetSummary')),codes:[400],description:'Mặc định tháng/năm hiện tại theo Asia/Ho_Chi_Minh. data là mảng trực tiếp.'});
add('post','/budgets','Ngân sách','Tạo hoặc cập nhật hạn mức',{body:'BudgetSave',example:{categoryId:null,amountLimit:3000000,month:11,year:2026},data:ref('Budget'),codes:[400],capture:'budget',description:'Upsert theo userId/categoryId/month/year, luôn 200. categoryId null là tổng tháng; danh mục riêng phải là expense của user. Có thể sửa hoặc xóa theo ID bằng PUT/DELETE.'});
schemas.BudgetUpdate = obj({ amountLimit: money }, ['amountLimit']);
add('put','/budgets/{id}','Ngân sách','Cập nhật hạn mức theo ID',{body:'BudgetUpdate',example:{amountLimit:3000000},data:ref('Budget'),codes:[400,404]});
add('delete','/budgets/{id}','Ngân sách','Xóa ngân sách theo ID',{data:obj({id}),codes:[400,404],description:'Chỉ xóa ngân sách thuộc tài khoản hiện tại; không xóa giao dịch.'});
add('get','/goals','Mục tiêu','Danh sách mục tiêu',{data:obj({goals:arr(ref('Goal'))}),description:'Sắp xếp createdAt giảm dần. Filter/sort ưu tiên, tiến độ và deadline được thực hiện ở frontend.'});
add('post','/goals','Mục tiêu','Tạo mục tiêu',{body:'GoalCreate',example:{name:'Mua laptop demo',targetAmount:10000000,currentAmount:0,description:'Tiết kiệm học tập',deadline:'2027-12-31T16:59:59.000Z',priority:false},status:201,data:obj({goal:ref('Goal')}),codes:[400],capture:'goal'});
add('get','/goals/{id}','Mục tiêu','Chi tiết và lịch sử đóng góp',{data:obj({goal:ref('Goal')}),codes:[400,404]});
add('put','/goals/{id}','Mục tiêu','Cập nhật mục tiêu',{body:'GoalUpdate',example:{priority:true},data:obj({goal:ref('Goal')}),codes:[400,404],description:'Cập nhật từng trường; sửa currentAmount không tạo fundingHistory. Trạng thái lưu là active/completed; sắp hạn/quá hạn và % được tính ở UI.'});
add('patch','/goals/{id}/add-funds','Mục tiêu','Thêm tiền và lưu lịch sử',{body:'AddFunds',example:{amount:500000,date:'2026-11-14T05:00:00.000Z',note:'Tiết kiệm tháng này'},data:obj({goal:ref('Goal')}),codes:[400,404,409],capture:'funding',description:'Tăng currentAmount và thêm fundingHistory cùng một cập nhật có kiểm tra cạnh tranh. Đủ tiền tự completed. Không tạo giao dịch thu/chi.'});
add('patch','/goals/{id}/undo-last-fund','Mục tiêu','Hoàn tác khoản đóng góp cuối',{body:'UndoFunds',example:{fundingId:'507f1f77bcf86cd799439012'},data:obj({goal:ref('Goal')}),codes:[400,404,409],description:'Phải gửi _id của phần tử CUỐI fundingHistory hiện tại, không dựa trên ngày người dùng nhập. Trừ tiền và xóa phần tử đó; từ chối lịch sử cũ hoặc số dư âm.'});
add('delete','/goals/{id}','Mục tiêu','Xóa mục tiêu và lịch sử',{data:obj({id}),codes:[400,404],description:'Xóa vĩnh viễn mục tiêu cùng toàn bộ fundingHistory, không tác động giao dịch thu/chi.'});
add('get','/statistics/monthly','Thống kê','Thu chi theo 12 tháng',{query:[periods[1]],data:obj({monthly:arr(obj({year:integer(1900,9999),month:integer(1,12),monthLabel:str(),income:num(),expense:num(),balance:num()}))}),codes:[400],description:'Có year: 12 tháng của năm đó. Không year: 12 tháng đến tháng hiện tại. month/type dù validator chấp nhận nhưng không áp dụng trong service này.'});
add('get','/statistics/categories','Thống kê','Tổng giao dịch theo danh mục',{query:[...periods,q('type',type,'Mặc định expense; chọn income để xem thu nhập')],data:obj({categories:arr(obj({categoryId:id,category:str(),amount:num(),count:integer(0,Number.MAX_SAFE_INTEGER)}))}),codes:[400],description:'month yêu cầu year. Không year: toàn bộ thời gian. Sắp xếp amount giảm dần.'});
add('get','/dashboard','Dashboard','Tổng quan tài chính tháng hiện tại',{data:obj({dashboard:obj({totalIncome:num(),totalExpense:num(),balance:num(),transactionCount:integer(0,Number.MAX_SAFE_INTEGER)})}),description:'Chỉ dữ liệu của JWT hiện tại, tháng hiện tại theo Asia/Ho_Chi_Minh.'});
add('get','/admin/dashboard','Admin','Thống kê toàn hệ thống',{data:obj({dashboard:obj({totalUsers:integer(0,Number.MAX_SAFE_INTEGER),activeUsers:integer(0,Number.MAX_SAFE_INTEGER),inactiveUsers:integer(0,Number.MAX_SAFE_INTEGER),totalTransactions:integer(0,Number.MAX_SAFE_INTEGER)})}),description:'Chỉ Admin đang hoạt động.'});
add('get','/admin/users','Admin','Danh sách người dùng',{data:obj({users:arr(ref('User'))}),description:'Chỉ Admin. Không trả password. Chưa có search/phân trang ở API; frontend tìm theo tên/email.'});
add('post','/admin/users','Admin','Tạo người dùng',{body:'AdminCreate',status:201,data:obj({user:ref('User')}),codes:[400],capture:'adminUser',description:'Chỉ Admin; có thể tạo user/admin. Dùng tài khoản demo riêng.'});
add('get','/admin/users/{id}','Admin','Chi tiết người dùng',{data:obj({user:ref('User')}),codes:[400,404]});
add('put','/admin/users/{id}','Admin','Cập nhật người dùng',{body:'AdminUpdate',example:{name:'Người dùng demo cập nhật'},data:obj({user:ref('User')}),codes:[400,404,409,503],description:'Admin không được đổi mật khẩu. Email cần xác minh từ cả hai hộp thư của chủ tài khoản. Không tự hạ quyền/vô hiệu hóa chính mình hay Admin hoạt động cuối cùng.'});
add('patch','/admin/users/{id}/status','Admin','Khóa hoặc mở khóa người dùng',{body:'StatusUpdate',example:{isActive:false},data:obj({user:ref('User')}),codes:[400,404],description:'Khóa sẽ chặn cả JWT đang có. Không khóa chính mình hoặc Admin hoạt động cuối cùng.'});
add('delete','/admin/users/{id}','Admin','Xóa người dùng và dữ liệu liên quan',{data:obj({id}),codes:[400,404],description:'NGUY HIỂM: xóa tài khoản cùng giao dịch, danh mục, ngân sách, mục tiêu. Chỉ dùng userId demo đã kiểm tra. Không xóa chính mình/Admin cuối cùng.'});
schemas.SettingsUpdate = obj({ theme: str({enum:['light','dark','system']}), accent: str({enum:['blue','green','purple','pink']}), currency: str({enum:['VND','USD','EUR']}), locale: str({enum:['vi-VN','en-US','de-DE']}), grouping: bool, symbolPosition: str({enum:['before','after']}), pageSize: {type:'integer',enum:[5,10,20,50]}, notifications: obj({budgetWarning:bool,budgetExceeded:bool,goalProgress:bool,goalCompleted:bool,reminder:bool}) });
schemas.NotificationRead = obj({read:{type:'boolean',enum:[true]}},['read']);
schemas.AccountDelete = obj({confirmation:str({enum:['XÓA']}),currentPassword:password,credential:str({writeOnly:true})},['confirmation']);
const notification = obj({_id:id,type:str(),message:str(),href:str(),readAt:{...date,nullable:true},createdAt:date});
add('get','/settings','Cài đặt','Đọc cài đặt tài khoản',{data:obj({settings:ref('SettingsUpdate')})});
add('patch','/settings','Cài đặt','Lưu cài đặt tài khoản',{body:'SettingsUpdate',example:{theme:'light',accent:'blue',currency:'VND',pageSize:10},data:obj({settings:ref('SettingsUpdate')}),codes:[400],description:'Cập nhật từng trường, từ chối trường lạ. Tiền tệ chỉ là định dạng; không quy đổi giá trị VND đã lưu.'});
add('get','/notifications','Thông báo','Danh sách thông báo và số chưa đọc',{query:[q('page',integer(1,100000),'Trang, 20 thông báo mỗi trang')],data:obj({notifications:arr(notification),unreadCount:integer(0,Number.MAX_SAFE_INTEGER),total:integer(0,Number.MAX_SAFE_INTEGER),page:integer(1,100000),pageSize:integer(20,20)}),codes:[400],description:'Đối soát ngân sách/mục tiêu và lời nhắc trong ứng dụng. Chống trùng theo user/key; chỉ tính expense cho ngân sách.'});
add('patch','/notifications/read-all','Thông báo','Đánh dấu tất cả đã đọc');
add('patch','/notifications/{id}','Thông báo','Đánh dấu một thông báo đã đọc',{body:'NotificationRead',example:{read:true},data:obj({notification}),codes:[400,404]});
add('delete','/notifications/{id}','Thông báo','Xóa thông báo',{codes:[400,404],description:'Ẩn thông báo và giữ dấu chống trùng. Chỉ tài nguyên thuộc JWT hiện tại.'});
add('delete','/users/me','Tài khoản','Xóa vĩnh viễn tài khoản hiện tại',{body:'AccountDelete',example:{confirmation:'XÓA',currentPassword:'<mật khẩu tài khoản thử nghiệm>'},codes:[400,404,503],description:'Local: currentPassword. Google-only: credential ID token đã xác minh, đúng sub, phát hành trong 5 phút. Không cho Admin tự xóa. Xóa dữ liệu theo chủ sở hữu; yêu cầu xóa được lưu bền vững để dọn tiếp sau gián đoạn trên Mongo standalone. Không thể hoàn tác.'});
schemas.BankCreate = obj({bank:str({maxLength:100}),accountName:str({maxLength:100}),accountNumber:str({pattern:'^[0-9]{4,50}$'})},['bank','accountName','accountNumber']);
schemas.BankReview = obj({action:str({enum:['import','internal','ignored']}),category:id,confirmExternal:bool},['action']);
schemas.SepayWebhook = obj({id:integer(1,Number.MAX_SAFE_INTEGER),gateway:str(),transactionDate:str(),accountNumber:str(),transferType:str({enum:['in','out']}),transferAmount:money,content:str(),referenceCode:str()},['id','gateway','transactionDate','accountNumber','transferType','transferAmount']);
add('get','/bank-connections','Ngân hàng Test','Danh sách liên kết thử',{data:obj({connections:arr(obj({id,bank:str(),accountName:str(),accountNumberMasked:str(),active:bool,lastSyncAt:{...date,nullable:true}}))})});
add('post','/bank-connections','Ngân hàng Test','Tạo liên kết thử và khóa một lần',{body:'BankCreate',example:{bank:'Vietcombank',accountName:'Tài khoản thử',accountNumber:'1234567890'},status:201,data:obj({connection:obj({id}),webhookPath:str(),secret:str({writeOnly:true})}),codes:[400,503],description:'Chỉ Test mode. Secret một lần, không phải xác minh quyền sở hữu ngân hàng thật.',capture:'bank'});
add('delete','/bank-connections/{id}','Ngân hàng Test','Ngắt liên kết thử',{codes:[400,404]});
add('get','/bank-connections/{id}/events','Ngân hàng Test','Lịch sử webhook thử',{data:obj({events:arr(obj({_id:id,type,amount:money,status:str()}))}),codes:[400,404]});
add('patch','/bank-connections/{id}/events/{eventId}','Ngân hàng Test','Duyệt sự kiện thử',{body:'BankReview',example:{action:'internal'},data:obj({event:obj({_id:id,status:str()})}),codes:[400,404,409],description:'import cần category thuộc user, phù hợp loại và confirmExternal: true; internal/ignored không tạo giao dịch.'});
operations.at(-1).operation.parameters.push({name:'eventId',in:'path',required:true,schema:id});
add('post','/bank-webhooks/sepay/test/{id}','Ngân hàng Test','Nhận webhook SePay Test',{body:'SepayWebhook',example:{id:12345,gateway:'Vietcombank',transactionDate:'2026-10-02 10:30:00',accountNumber:'1234567890',transferType:'in',transferAmount:500000,content:'Giao dịch thử',referenceCode:'TEST123'},publicAccess:true,data:obj({duplicate:bool}),codes:[400,401,403,404,409,503],description:'HMAC-SHA256 của timestamp + dấu chấm + raw body; timestamp Unix giây trong ±300 giây. Không dùng cấu hình Live.'});
operations.at(-1).operation.parameters.push({name:'X-SePay-Timestamp',in:'header',required:true,schema:str()},{name:'X-SePay-Signature',in:'header',required:true,schema:str()});
const paths = {};
for(const item of operations) (paths[item.path] ??= {})[item.method]=item.operation;
paths['/health'].get.responses['200'].content['application/json'].schema=obj({success:bool,message:str(),timestamp:date});
function sample(schema, key = '') {
  if (schema.$ref) return sample(schemas[schema.$ref.split('/').at(-1)], key);
  if (schema.example !== undefined) return schema.example;
  if (schema.enum) return schema.enum[0];
  if (schema.nullable) return null;
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties || {}).map(([k,v]) => [k,sample(v,k)]));
  if (schema.type === 'array') return [sample(schema.items)];
  if (schema.type === 'boolean') return true;
  if (schema.type === 'number' || schema.type === 'integer') return key === 'month' ? 11 : key === 'year' ? 2026 : Math.max(schema.minimum || 0, 1);
  if (schema.format === 'date-time') return '2026-11-14T05:00:00.000Z';
  if (key === 'token') return '<JWT do server cấp sau đăng nhập>';
  if (key === 'name') return 'Người dùng demo';
  return 'Dữ liệu minh họa';
}
for (const item of operations) {
  const content = item.operation.responses[item.status].content['application/json'];
  content.example = sample(content.schema);
  if ('message' in content.example) content.example.message = item.summary;
}
export default {openapi:'3.0.3',info:{title:'Ví Của Tôi – REST API',version:'1.0.0',description:'Tài liệu theo source hiện tại. Try it out gọi API thật và có thể thay đổi MongoDB. Chỉ dùng tài khoản và bản ghi demo. Không nhập Bearer vào ô token: Swagger tự thêm tiền tố. PUT hiện hỗ trợ cập nhật từng trường để tương thích frontend.'},servers:[{url:'/api',description:'Backend đang phục vụ Swagger (localhost:5000 khi chạy local)'}],tags:[...new Set(operations.map(o=>o.tag))].map(name=>({name})),components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer',bearerFormat:'JWT'}},schemas},paths};
