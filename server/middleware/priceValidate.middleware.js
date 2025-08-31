import Booking from "../model/tripdetail.model.js";
import { getCountryCode } from "./common.midddlware.js";

const apiKey = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjMwM2FiNWUyOGJmMDQ3ZTU5NGI3MzVkNjk3NDg4MmYzIiwiaCI6Im11cm11cjY0In0='; // Replace with actual API key

export const validate = async (req, res, next) => {
  try {
    console.log("REQ BODY:", req.body);

    const { bookingDetails, user } = req.body.finalBookingDetails;
    const { outstationData, carDetails } = bookingDetails;

    const { tripType, sourceCoords, destinationCoords } = outstationData;

    // ✅ Get country check
    const sourceCountry = await getCountryCode(sourceCoords.lat, sourceCoords.lon);
    const destCountry = await getCountryCode(destinationCoords.lat, destinationCoords.lon);

    if (sourceCountry !== "IND" || destCountry !== "IND") {
      return res
        .status(400)
        .json({ error: "Source or destination is outside India" });
    }

    const routeUrl = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${sourceCoords.lon},${sourceCoords.lat}&end=${destinationCoords.lon},${destinationCoords.lat}&alternative_routes[share_factor]=0.6&alternative_routes[target_count]=3`;
    // ✅ Fetch route
    const routeRes = await fetch(routeUrl);
    const routeData = await routeRes.json();

    if (!routeData.features || routeData.features.length === 0) {
      return res.status(400).json({ error: "Could not calculate route" });
    }

    const segment = routeData.features[0].properties.segments[0];
    var distanceKm = (segment.distance / 1000).toFixed(2);

    // ✅ Utility to calculate price with service + GST
    function calculatePrice(base) {
      const service = base * 0.02; // 2% service
      const gstOnService = service * 0.18; // 18% GST on service
      return Math.round(base + service + gstOnService);
    }

    // ✅ Fare structure
    const fareConfig = {
      "Swift Dzire": { base: 100, oneWay: 22, roundTrip: 12 },
      "Maruti Ertiga": { base: 100, oneWay: 28, roundTrip: 15 },
      "Kia Carens": { base: 100, oneWay: 30, roundTrip: 16 },
      "Maruti Suzuki Ciaz": { base: 100, oneWay: 38, roundTrip: 20 },
      "Toyota Innova Crysta": { base: 100, oneWay: 34, roundTrip: 18 },
      "14-50 Seater Tempo Traveller": { base: 100, oneWay: 48, roundTrip: 25 },
    };

    const car = fareConfig[carDetails.name];
    if (!car) {
      return res.status(400).json({
        success: false,
        message: "Not valid car name",
      });
    }

    // ✅ Choose rate by tripType
    // ✅ Initializing variables for calculation
let billableDistanceKm = distanceKm;
let totalBasePrice = car.base;
const rate = tripType === "oneway" ? car.oneWay : car.roundTrip;

// ✅ Oneway trip logic: Apply 300km minimum charge
if (tripType === 'oneway' && billableDistanceKm < 300) {
    billableDistanceKm = 300;
}

// ✅ Round trip logic
if (tripType === 'round') {
    // Convert date strings to Date objects
    const start = new Date(outstationData.date);
    const end = new Date(outstationData.returnDate);

    // Calculate the difference in days
    const differenceInMilliseconds = Math.abs(end - start);
    const oneDayInMilliseconds = 1000 * 60 * 60 * 24;
    const differenceInDays = Math.floor(differenceInMilliseconds / oneDayInMilliseconds);

    // ✅ Apply 300km per day minimum charge
    const minBillableDistance = differenceInDays * 300;
    billableDistanceKm = Math.max(distanceKm, minBillableDistance);

    // ✅ Add base price for subsequent days
    if (differenceInDays > 1) {
        totalBasePrice += (differenceInDays - 1) * 400;
    }
  }
    const basePrice = totalBasePrice + billableDistanceKm * rate;
    const finalFare = calculatePrice(basePrice);


    req.amount = finalFare * 0.50;
    console.log("Calculated Fare:", finalFare);

    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
