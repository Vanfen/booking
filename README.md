# AutopalBookingDemo - Demo Version

A **demonstration version** of a professional booking management system. This version uses browser localStorage instead of a database, making it perfect for showcasing features without any setup requirements.

## 🚀 Quick Start (Demo)

1. **Clone the repository**:
```bash
git clone <repository-url>
cd BookingDemo
```

2. **Install minimal dependencies**:
```bash
pip install -r requirements.txt
```

3. **Run the demo**:
```bash
uvicorn app.main:app --reload
```

4. **Access the demo**:
- **Public Booking**: http://localhost:8000
- **Admin Dashboard**: http://localhost:8000/dashboard
- **API Documentation**: http://localhost:8000/docs

## 📧 Email Notifications Setup (Optional)

To enable email notifications for booking updates:

1. **Copy the environment template**:
```bash
cp env.example .env
```

2. **Configure your email settings** in `.env`:
```env
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SENDER_EMAIL=your-email@gmail.com
```

3. **Gmail Setup** (recommended):
   - Enable 2-factor authentication
   - Generate an App Password
   - Use the App Password (not your regular password)

4. **Other Email Providers**:
   - **Outlook**: `smtp-mail.outlook.com:587`
   - **Yahoo**: `smtp.mail.yahoo.com:587`
   - **Custom SMTP**: Update server and port accordingly

**Note**: Email notifications work automatically when:
- Creating new bookings (admin dashboard)
- Updating existing bookings (admin dashboard)
- Public bookings via the homepage
- Booking status changes

If no email configuration is provided, notifications will be logged to console.

## 🎯 Demo Features

### Public Booking Interface
- **Multi-language support** (English, Russian, Latvian)
- **Interactive calendar** with availability checking
- **Professional booking form** with validation
- **Real-time booking confirmation**

### Admin Dashboard
- **Statistics overview** (clients, employees, bookings)
- **Recent bookings** display
- **Quick navigation** to all management sections

### User Management
- **Employee Management**: Add, edit, delete employees
- **Client Management**: Add, edit, delete clients
- **Search and filtering** capabilities
- **Professional profile management**

### Booking Management
- **Interactive calendar** with FullCalendar integration
- **Color-coded status** indicators (pending, confirmed, completed, cancelled)
- **Drag-and-drop** booking creation
- **Full CRUD operations** for bookings
- **Status management** with visual indicators

## 🔧 Demo Architecture

### localStorage Storage
- **No Database Required**: All data stored in browser localStorage
- **Isolated Demo Data**: Each user has their own demo experience
- **Persistent Sessions**: Data persists across browser sessions
- **Easy Reset**: One-click demo data reset

### Email Notifications
- **Booking Notifications**: Automatic email alerts for booking creation/updates
- **Client Notifications**: Customers receive booking confirmations
- **Status Updates**: Email notifications for booking status changes
- **Optional Setup**: Works without email configuration (falls back to console logging)

### Tech Stack
- **Backend**: FastAPI (Python web framework)
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Templates**: Jinja2 for server-side rendering
- **Storage**: Browser localStorage (no database)
- **Calendar**: FullCalendar for interactive booking management
- **Email**: SMTP email notifications (optional)

## 📊 Default Demo Data

The demo comes pre-loaded with:
- **1 Admin User**: admin@demo.com
- **2 Sample Employees**: John Smith, Jane Doe  
- **1 Sample Client**: Bob Johnson
- **2 Sample Bookings**: Upcoming appointments

## 🎮 Try These Features

1. **Create a Public Booking**: Go to homepage, select date/time, fill details
2. **Manage Bookings**: Access `/bookings` for calendar management
3. **Add New Users**: Try `/employees` or `/clients` to add users
4. **Explore Dashboard**: View statistics and recent activity

## 🔄 Reset Demo Data

- Click "Reset Demo Data" in the demo banner
- Or use the floating reset button
- Restores all default demo data instantly

## 🎭 Demo User Roles

1. **Admin**: Full access to all features
   - Manage all users and bookings
   - View comprehensive statistics
   - Access all management interfaces

2. **Employee**: Service provider interface
   - View assigned bookings
   - Update booking status
   - Manage their profile

3. **Client**: Customer interface
   - Create booking requests
   - View their own bookings
   - Update personal information

## 🔗 Navigation

- **Homepage**: `/` - Public booking interface
- **Dashboard**: `/dashboard` - Admin overview
- **Bookings**: `/bookings` - Calendar management
- **Employees**: `/employees` - Employee management
- **Clients**: `/clients` - Client management
- **Profile**: `/profile` - User profile

## 📱 Mobile Responsive

The demo is fully responsive and works perfectly on:
- 🖥️ Desktop computers
- 📱 Tablets
- 📲 Mobile phones

## 🛡️ Demo Limitations

- **Data Storage**: Browser localStorage only
- **No Authentication**: Simplified for demo purposes
- **Email Setup**: Requires manual configuration for notifications
- **No File Uploads**: Profile images are placeholder
- **Browser-Specific**: Data doesn't sync across different browsers

## 🎯 Perfect For

- **Potential Customers**: See the system in action
- **Developers**: Understand the architecture
- **Decision Makers**: Evaluate functionality
- **Sales Demos**: Show features without setup

## 🚀 Demo Highlights

- **Zero Setup**: No database installation required
- **Instant Access**: Works immediately after git clone
- **Full Features**: All core functionality available
- **Real Interactions**: Fully functional interface
- **Professional UI**: Production-ready design

## 📋 Demo Instructions

For detailed usage instructions, see [DEMO_INSTRUCTIONS.md](DEMO_INSTRUCTIONS.md)

## 🔄 From Demo to Production

This demo showcases the full system architecture. For production deployment:
- Replace localStorage with a proper database
- Add authentication and security features
- Configure email notifications (already implemented)
- Add file upload capabilities
- Configure production environment

## 💡 Technical Architecture

```
Demo Architecture:
├── FastAPI Backend (Simplified)
├── Browser localStorage (Data Storage)
├── Jinja2 Templates (Server-side rendering)
├── Vanilla JavaScript (Client-side logic)
├── CSS3 (Responsive styling)
└── FullCalendar (Calendar widget)
```

## 🎉 Enjoy the Demo!

This demonstration version provides a complete preview of a professional booking management system. All features are fully functional and demonstrate real-world usage patterns.

---

*This demo version is designed to showcase the full potential of the system without any setup requirements.* 