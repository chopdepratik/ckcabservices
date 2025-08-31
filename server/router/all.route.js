import express from 'express'
import { validate } from '../middleware/priceValidate.middleware.js'
import { createOrder, getData, getDetails, getSuggetion, verifyPayment } from '../controller/all.controller.js'

const router = express.Router()

router.post('/create-order',validate,createOrder);
router.post('/getdata',getData);
router.get('/suggest',getSuggetion);
router.post('/verify-payment',verifyPayment)
router.get('/getdetails/:order_id',getDetails)

export {router}