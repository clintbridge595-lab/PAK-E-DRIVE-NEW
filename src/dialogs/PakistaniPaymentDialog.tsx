import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getLockedVehicleRate, isValidCardLuhn, isValidPakistaniPhone } from '../utils/security';
import { Car } from '../types';
import {
  X,
  CheckCircle,
  Lock,
  ShieldCheck
} from 'lucide-react';

interface PakistaniPaymentDialogProps {
  car: Car;
  onDismiss: () => void;
}

type GatewayId = 'JAZZCASH' | 'EASYPAISA' | 'PAYFAST' | 'ONE_LINK';

function formatCardExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export const PakistaniPaymentDialog: React.FC<PakistaniPaymentDialogProps> = ({ car, onDismiss }) => {
  const { recordPaymentNotification, userProfile } = useApp();
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>('JAZZCASH');
  const [mobileNumber, setMobileNumber] = useState(userProfile.phone || '');
  const [cnicLast6, setCnicLast6] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [txnId, setTxnId] = useState('');

  const lockedRate = getLockedVehicleRate(car);
  const fare = lockedRate.tenHourRate || lockedRate.dailyRate;
  const advanceToken = Math.round(fare * 0.25);
  const securityDepositEscrow = 10000;
  const totalPayable = advanceToken + securityDepositEscrow;

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (selectedGateway === 'JAZZCASH' || selectedGateway === 'EASYPAISA') {
      if (!isValidPakistaniPhone(mobileNumber)) {
        setFormError('Please enter a valid 11-digit Pakistani mobile wallet number (e.g. 03001234567).');
        return;
      }
      if (cnicLast6.replace(/\D/g, '').length !== 6) {
        setFormError('Please enter the exact last 6 digits of your CNIC.');
        return;
      }
    } else if (selectedGateway === 'PAYFAST') {
      if (!isValidCardLuhn(cardNumber)) {
        setFormError('Please enter a valid Visa or Mastercard number.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        setFormError('Please enter card expiry in valid MM/YY format.');
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setFormError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
    }

    setIsProcessing(true);
    setTimeout(() => {
      const generatedTxn = `PKR-TXN-${Date.now().toString().slice(-6)}`;
      setTxnId(generatedTxn);
      // Immediately wipe sensitive card & CNIC inputs from React memory
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCnicLast6('');
      recordPaymentNotification(car.name, totalPayable, selectedGateway, generatedTxn);
      setIsProcessing(false);
      setPaymentSuccess(true);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 leading-tight">
              Secure Advance & Escrow Payment
            </h3>
            <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Encrypted Session • Official Pakistani Gateways</span>
            </p>
          </div>
          <button onClick={onDismiss} className="p-1 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {paymentSuccess ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-gray-900">
              Payment Successful & Escrow Locked!
            </h4>
            <p className="text-xs text-gray-500">
              Txn ID: <span className="font-mono font-bold text-gray-800">{txnId || `PKR-TXN-${Date.now().toString().slice(-6)}`}</span>
            </p>
            <p className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
              PKR {totalPayable.toLocaleString()} received via {selectedGateway}. PKR 10,000 security deposit is held safely in escrow.
            </p>
            <button
              onClick={onDismiss}
              className="w-full py-2.5 rounded-xl bg-[#111827] text-white text-xs font-bold"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handlePay} className="space-y-4">
            {/* Fare Breakdown Card */}
            <div className="bg-[#F8F9FA] rounded-2xl p-3 border border-gray-200 text-xs space-y-2">
              <div className="font-bold text-gray-900 flex justify-between">
                <span>Booking: {car.name}</span>
                <span>PKR {fare.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Advance Token (25%):</span>
                <span className="font-bold text-[#132238]">PKR {advanceToken.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Refundable Escrow Security Deposit:</span>
                <span className="font-bold text-emerald-700">PKR {securityDepositEscrow.toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-gray-200 flex justify-between font-black text-sm text-gray-900">
                <span>Total Online Advance Due:</span>
                <span className="text-[#132238]">PKR {totalPayable.toLocaleString()}</span>
              </div>
              <p className="text-[10px] text-gray-500 leading-tight">
                🔒 Security deposit is held in Escrow and automatically refunded to your original payment method upon vehicle inspection.
              </p>
            </div>

            {/* Gateway Selector Chips */}
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">
                Select Pakistani Gateway
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(
                  [
                    { id: 'JAZZCASH', name: 'JazzCash Wallet' },
                    { id: 'EASYPAISA', name: 'EasyPaisa Wallet' },
                    { id: 'PAYFAST', name: 'Visa / Mastercard' },
                    { id: 'ONE_LINK', name: '1Link Bank Transfer' }
                  ] as { id: GatewayId; name: string }[]
                ).map(gw => (
                  <button
                    key={gw.id}
                    type="button"
                    onClick={() => {
                      setSelectedGateway(gw.id);
                      setFormError(null);
                    }}
                    className={`p-2.5 rounded-xl border text-left font-bold transition-colors ${
                      selectedGateway === gw.id
                        ? 'border-[#132238] bg-[#132238] text-white shadow-xs'
                        : 'border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100'
                    }`}
                  >
                    {gw.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Input fields based on gateway */}
            {selectedGateway === 'JAZZCASH' || selectedGateway === 'EASYPAISA' ? (
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-gray-600 block mb-1">
                    {selectedGateway} Registered Mobile Number
                  </label>
                  <input
                    type="text"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="03001234567"
                    required
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
                  />
                </div>
                <div>
                  <label className="text-gray-600 block mb-1">CNIC Last 6 Digits</label>
                  <input
                    type="text"
                    value={cnicLast6}
                    onChange={(e) => setCnicLast6(e.target.value)}
                    placeholder="123456"
                    maxLength={6}
                    required
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
                  />
                </div>
              </div>
            ) : selectedGateway === 'PAYFAST' ? (
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-gray-600 block mb-1">Card Number (Visa / Master)</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4111 2222 3333 4444"
                    required
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatCardExpiryInput(e.target.value))}
                    placeholder="MM/YY"
                    maxLength={5}
                    required
                    className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="CVV"
                    maxLength={4}
                    required
                    className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1 text-gray-700">
                <p className="font-bold text-gray-900">1Link Bill Payment (Invoice)</p>
                <p>1Bill Prefix: <span className="font-mono font-bold">100234</span></p>
                <p>Consumer No: <span className="font-mono font-bold">923152292493</span></p>
                <p className="text-[10px] text-gray-500">Payable via HBL, Meezan, Bank Alfalah, UBL & all mobile apps.</p>
              </div>
            )}

            {formError && (
              <p className="text-[11px] text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold transition-colors shadow-md flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {isProcessing
                  ? "Connecting to Pakistani Gateway..."
                  : `Pay PKR ${totalPayable.toLocaleString()} Advance`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
