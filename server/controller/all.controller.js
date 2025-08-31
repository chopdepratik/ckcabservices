import { getCountryCode } from "../middleware/common.midddlware.js";
import crypto from "crypto";
import Razorpay from 'razorpay'
import Booking from "../model/tripdetail.model.js";

const apiKey = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjMwM2FiNWUyOGJmMDQ3ZTU5NGI3MzVkNjk3NDg4MmYzIiwiaCI6Im11cm11cjY0In0='; // Replace with actual API key

export const getSuggetion = async (req, res) => {

    const { q } = req.query;
    console.log(q)
    if (!q) return res.json([]);

    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&q=${encodeURIComponent(q)}`, {
            headers: {
                "User-Agent": "ckcab/1.0 (chopdepratik60@gmail.com)"
            }
        });
        if (!response.ok) {
            const text = await response.text();
            console.error("Error response:", text);
            throw new Error(`Request failed with status ${response.status}`);
        }
        const data = await response.json();
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch suggestions' });
    }
};


export const getData = async (req, res) => {
    try {
        const { source, destination, tripType } = req.body; // source: { lat, lon, name }, destination: { lat, lon, name }
        console.log('source', source)
        // ✅ Check both coordinates are in India
        const sourceCountry = await getCountryCode(source.lat, source.lon);
        const destCountry = await getCountryCode(destination.lat, destination.lon);
        console.log('handlling')
        if (sourceCountry !== 'IND' || destCountry !== 'IND') {
            return res.status(400).json({ error: "Source or destination is outside India" });
        }

        // ✅ Get route with improved accuracy
        const routeUrl = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${source.lon},${source.lat}&end=${destination.lon},${destination.lat}&alternative_routes[share_factor]=0.6&alternative_routes[target_count]=3`;


        const routeRes = await fetch(routeUrl);
        const routeData = await routeRes.json();

        if (routeData.features && routeData.features.length > 0) {
            const segment = routeData.features[0].properties.segments[0];
            const distanceKm = (segment.distance / 1000).toFixed(2);
            const durationMinutes = Math.round(segment.duration / 60);

            function calculatePrice(base) {
                const service = base * 0.02;        // 2% service
                const gstOnService = service * 0.18; // 18% on that 2%
                return (base + service + gstOnService).toFixed(0);
            }

            const bDzire = calculatePrice(100 + 520 + distanceKm * (tripType == 'oneway' ? 22 : 12));
            const bErtiga = calculatePrice(100 + 699 + distanceKm * (tripType == 'oneway' ? 28 : 15));
            const bCarens = calculatePrice(100 + 720 + distanceKm * (tripType == 'oneway' ? 30 : 16)); // fixed comma
            const bCiaz = calculatePrice(100 + 772 + distanceKm * (tripType == 'oneway' ? 38 : 20));
            const bCrysta = calculatePrice(100 + 800 + distanceKm * (tripType == 'oneway' ? 34 : 18));
            const bTraveller = calculatePrice(100 + 700 + distanceKm * (tripType == 'oneway' ? 48 : 25));

            const Dzire = calculatePrice(100 + distanceKm * (tripType == 'oneway' ? 22 : 12));
            const Ertiga = calculatePrice(100 + distanceKm * (tripType == 'oneway' ? 28 : 15));
            const Carens = calculatePrice(100 + distanceKm * (tripType == 'oneway' ? 30 : 16));
            const Ciaz = calculatePrice(100 + distanceKm * (tripType == 'oneway' ? 38 : 20));
            const Crysta = calculatePrice(100 + distanceKm * (tripType == 'oneway' ? 34 : 18));
            const Traveller = calculatePrice(100 + distanceKm * (tripType == 'oneway' ? 48 : 25));


            return res.json({
                from: source.name,
                to: destination.name,
                distanceKm:tripType=='round'? distanceKm*2:distanceKm,
                durationMinutes,
                fare: {
                    'Swift Dzire': Dzire,
                    'Maruti Ertiga': Ertiga,
                    'Kia Carens': Carens,
                    'Maruti Suzuki Ciaz': Ciaz,
                    'Toyota Innova Crysta': Crysta,
                    '14-50 Seater Tempo Traveller': Traveller
                },
                basePrice: {
                    'Swift Dzire': bDzire,
                    'Maruti Ertiga': bErtiga,
                    'Kia Carens': bCarens,
                    'Maruti Suzuki Ciaz': bCiaz,
                    'Toyota Innova Crysta': bCrysta,
                    '14-50 Seater Tempo Traveller': bTraveller
                }

            });

        } else {
            throw new Error("Could not calculate route");
        }
    } catch (error) {
        return res.status(400).json({ error: error.message });
    }
}

export const createOrder = async (req, res) => {
    const razorpay = new Razorpay({
        key_id: 'rzp_test_R5gCrNT8A2UC58',
        key_secret: '1liUz0kH6Mpt41iBNKMag5Wj'
    });

    try {
        const amount = req.amount;
        const { bookingDetails, user } = req.body.finalBookingDetails;
        const { outstationData, carDetails } = bookingDetails;

        if (!amount) {
            return res.status(400).json({ error: "Amount not found. Run validation first." });
        }

        const newBooking = await Booking.create({
            username:user.name,
            contact_number: user.contact,
            source: outstationData.sourceCoords.name,
            destination: outstationData.destinationCoords.name,
            pickup_date: outstationData.date,
            pickup_time: outstationData.time,
            return_date: outstationData.tripType=='oneway'?outstationData.date:outstationData.returnDate,
            car_name: carDetails.name,
            total_fee: amount*2,
            paid_fee: 0,
            remaining_fee: amount*2,
            payment_status: 'pending',
            confirmed: false
        });

        const options = {
            amount: amount * 100, 
            currency: "INR",
            receipt: newBooking._id.toString(),
        };

        const razorpayOrder = await razorpay.orders.create(options);

        newBooking.order_id = razorpayOrder.id;
        await newBooking.save();

        res.json({
            success: true,
            order_id: razorpayOrder.id,
            bookingId: newBooking._id,
            amount: options.amount,
        });

    } catch (error) {
        console.error("Error creating order:", error);
        res.status(500).json({ error: error.message });
    }
};


export const verifyPayment = async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    console.log(razorpay_order_id,razorpay_payment_id)

       const razorpay = new Razorpay({
        key_id: 'rzp_test_R5gCrNT8A2UC58',
        key_secret: '1liUz0kH6Mpt41iBNKMag5Wj'
    });

    try {
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        
        const expectedSignature = crypto.createHmac('sha256', razorpay.key_secret)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature === razorpay_signature) {
            const booking = await Booking.findOne({order_id: razorpay_order_id });
            if (!booking) {
                return res.status(404).json({ success: false, message: "Booking not found with this order ID" });
            }

            booking.payment_status = 'partial-complete';
            booking.confirmed = true;
            booking.paid_fee = (booking.total_fee)*0.50;
            booking.remaining_fee = (booking.total_fee)*0.50;
            booking.payment_id = razorpay_payment_id;
            await booking.save();
            console.log(razorpay_order_id)
            res.json({ success: true, message: "Payment verified and booking updated successfully", order_id: razorpay_order_id });
        } else {
            res.status(400).json({ success: false, message: "Payment verification failed" });
        }
    } catch (error) {
        console.error("Error verifying payment:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getDetails = async(req,res)=>{
    try {
        const {order_id} = req.params
        const trip_details = await Booking.findOne({order_id:order_id})

        if(!trip_details){
            return res.status(200).json({
                success:false,
                message:'data not found'
            })
        }

        res.status(200).json({
            success:true,
            message:'Data found',
            trip_details
        })
    } catch (error) {
        res.status(500).json({
            success:false,
            message:error.message
        })
    }
}

