# n8n Automation Marketplace

A comprehensive full-stack marketplace for buying and selling n8n automation workflows. Built with React frontend and Node.js/Express backend, featuring secure payments, automated deployment, and role-based access control.

## 🚀 Features

### For Buyers
- Browse automation workflows by category
- Secure purchases with Razorpay payment gateway
- Apply discount coupons
- Configure and deploy purchased automations
- Track order history and deployment status

### For Sellers
- Upload n8n workflow JSON files
- Set flexible pricing and descriptions
- Manage sales analytics and revenue
- Handle customer orders and support requests

### For Admins
- Approve/reject automation submissions
- Manage discount coupons
- View comprehensive analytics
- User management and moderation

## 🛠 Tech Stack

### Frontend
- **React 18** with Hooks
- **Tailwind CSS** for styling
- **Axios** for API calls
- **Lucide React** for icons

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Razorpay** for payments
- **n8n API** for workflow deployment
- **Nodemailer** for email notifications

## 📁 Project Structure

```
├── frontend/                 # React Application
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── utils/           # API client and utilities
│   │   ├── App.js           # Main application component
│   │   └── index.js         # React entry point
│   ├── public/
│   └── package.json
├── backend/                  # Node.js/Express API
│   ├── models/              # MongoDB schemas
│   ├── routes/              # API endpoints
│   ├── middleware/          # Authentication & validation
│   ├── utils/               # n8n integration & email service
│   ├── server.js            # Express server setup
│   └── .env.example         # Environment variables template
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- n8n instance (optional, for workflow deployment)
- Razorpay account (for payments)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd n8n-marketplace
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Setup Frontend**
   ```bash
   cd ../frontend
   npm install
   ```

### Configuration

Edit `backend/.env` with your settings:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/n8n-marketplace

# JWT
JWT_SECRET=your-super-secret-jwt-key-here

# Razorpay Payment Gateway
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# n8n Integration
N8N_WEBHOOK_URL=http://localhost:5678/webhook
N8N_API_KEY=your_n8n_api_key

# Email Service (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Frontend URL
FRONTEND_URL=http://localhost:3000

# Server
PORT=5000
NODE_ENV=development
```

### Running the Application

1. **Start MongoDB**
   ```bash
   # If using local MongoDB
   mongod
   ```

2. **Start Backend Server**
   ```bash
   cd backend
   npm run dev
   ```

3. **Start Frontend Server**
   ```bash
   cd frontend
   npm start
   ```

4. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## 🔐 Authentication

The application uses JWT (JSON Web Tokens) for authentication with role-based access control:

- **Buyer**: Can browse, purchase, and manage their orders
- **Seller**: Can upload automations, manage sales, and handle orders
- **Admin**: Full access to user management, analytics, and moderation

## 💳 Payment Integration

Integrated with Razorpay for secure payment processing:

- Supports INR currency
- Webhook verification for payment confirmation
- Automatic order status updates
- Refund management

## 🤖 n8n Integration

Seamless integration with n8n for workflow deployment:

- JSON file upload for automation workflows
- Automatic deployment to n8n instance
- Configuration management
- Execution monitoring

## 📧 Email Notifications

Automated email notifications using Nodemailer:

- Welcome emails for new users
- Order confirmations
- Deployment status updates
- Seller notifications

## 🔒 Security Features

- JWT authentication with secure tokens
- Password hashing with bcrypt
- Rate limiting to prevent abuse
- CORS protection
- Input validation and sanitization
- Role-based access control

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Automations
- `GET /api/automations` - List automations
- `POST /api/automations` - Upload automation (sellers)
- `GET /api/automations/:id` - Get automation details
- `PUT /api/automations/:id` - Update automation
- `DELETE /api/automations/:id` - Delete automation

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create order
- `PUT /api/orders/:id` - Update order status

### Payments
- `POST /api/payments/create-order` - Create Razorpay order
- `POST /api/payments/verify` - Verify payment
- `POST /api/payments/webhook` - Payment webhook

### Dashboard
- `GET /api/dashboard/admin/stats` - Admin statistics
- `GET /api/dashboard/seller/stats` - Seller statistics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions, please open an issue on GitHub or contact the development team.

---

Built with ❤️ for the n8n community
