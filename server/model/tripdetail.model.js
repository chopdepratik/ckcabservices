 import mongoose from "mongoose";

// Define the Mongoose schema for a Booking
const bookingSchema = new mongoose.Schema({
    // User information
    username: {
        type: String,
        required: [true, 'Username is required'],
        trim: true,
        minlength: [2, 'Username must be at least 2 characters long']
    },
    contact_number: {
        type: String,
        required: [true, 'Contact number is required'],
        trim: true,
        // Using a regular expression for basic validation of a 10-digit number
        match: [/^\d{10}$/, 'Contact number must be a 10-digit number']
    },
    
    // Trip details
    source: {
        type: String,
        required: [true, 'Source location is required'],
        trim: true
    },
    destination: {
        type: String,
        required: [true, 'Destination location is required'],
        trim: true
    },
    pickup_date: {
        type: Date,
        required: [true, 'Pickup date is required']
    },
    pickup_time: {
        type: String,
        required: [true, 'Pickup time is required'],
        trim: true
    },
    return_date: {
        type: Date,
        required: [true, 'Return date is required']
    },
    car_name: {
        type: String,
        required: [true, 'Car name is required'],
        trim: true
    },
    
    // Payment details
    total_fee: {
        type: Number,
        required: [true, 'Total fee is required'],
        min: [0, 'Total fee must be a positive number']
    },
    paid_fee: {
        type: Number,
        default: 0,
        min: [0, 'Paid fee must be a positive number']
    },
    remaining_fee: {
        type: Number,
        default: function() { return this.total_fee; },
        min: [0, 'Remaining fee must be a positive number']
    },
    payment_status: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'cancelled','partial-complete'],
        default: 'pending',
        required: true
    },
    payment_id: {
        type: String,
        trim: true,
        // The payment_id is not required initially, only after successful payment
        sparse: true // Ensures that indexes on this field only include documents where the field exists
    },
    confirmed: {
        type: Boolean,
        default: false,
        required: true
    },
    order_id:{
        type:String,
    }

}, {
    // Add timestamps to automatically manage `createdAt` and `updatedAt` fields
    timestamps: true 
});

// Create and export the Mongoose model
const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
