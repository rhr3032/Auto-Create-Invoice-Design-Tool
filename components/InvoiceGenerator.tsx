import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from './ui/dialog';
import { Eye, EyeOff, Save, RotateCcw, AlertCircle, Settings, Download, Share, Mail, Copy, Send, ExternalLink } from 'lucide-react';
import { toast } from "sonner";

// Import types
import { InvoiceData, EmailData, PreviewTab, BusinessInfoTab, InputMode } from '../types/invoice';

// Import constants
import { INITIAL_INVOICE_DATA, SAMPLE_INVOICE_DATA, INITIAL_EMAIL_DATA, MOCK_EXTRACTED_DATA } from '../constants/invoice';

// Import utilities
import { formatDate, generateEmailSubject, generateEmailBody, createEmailUrl } from '../utils/invoice';

// Import form sections
import { InvoiceDetailsSection, BusinessInformationSection, ProjectFinancialOverviewSection, PaymentScheduleSection, PaymentMethodsSection, AdditionalNotesSection } from './invoice/FormSections';

// Import email components
import { SendOptions, EmailComposer, EmailPreviewContent } from './invoice/EmailComponents';

// Import preview components
import { PaymentPageContent, InvoicePreviewContent } from './invoice/PreviewComponents';

export function InvoiceGenerator() {
  // State management
  const [invoiceData, setInvoiceData] = useState<InvoiceData>(SAMPLE_INVOICE_DATA);
  const [showPreview, setShowPreview] = useState(true);
  const [activePreviewTab, setActivePreviewTab] = useState<PreviewTab>('invoice');
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showEmailComposer, setShowEmailComposer] = useState(false);
  const [showSendOptions, setShowSendOptions] = useState(false);
  const [businessInfoTab, setBusinessInfoTab] = useState<BusinessInfoTab>('company');
  const [inputMode, setInputMode] = useState<InputMode>('manual');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [emailData, setEmailData] = useState<EmailData>(INITIAL_EMAIL_DATA);
  const [emailRecipient, setEmailRecipient] = useState('');

  // Refs for scrolling to sections
  const invoiceDetailsRef = useRef<HTMLDivElement>(null);
  const businessInfoRef = useRef<HTMLDivElement>(null);
  const projectFinancialRef = useRef<HTMLDivElement>(null);
  const paymentScheduleRef = useRef<HTMLDivElement>(null);
  const paymentMethodsRef = useRef<HTMLDivElement>(null);
  const additionalNotesRef = useRef<HTMLDivElement>(null);

  // Calculate totals whenever line items or tax rate changes
  useEffect(() => {
    const subtotal = invoiceData.lineItems.reduce((sum, item) => sum + item.amount, 0);
    const taxAmount = subtotal * (invoiceData.taxRate / 100);
    const total = subtotal + taxAmount;

    setInvoiceData(prev => ({
      ...prev,
      subtotal,
      taxAmount,
      total
    }));
  }, [invoiceData.lineItems, invoiceData.taxRate]);

  // Calculate payment schedule amounts when total or schedule changes
  useEffect(() => {
    if (invoiceData.paymentScheduleType === 'installments') {
      setInvoiceData(prev => ({
        ...prev,
        paymentSchedule: prev.paymentSchedule.map(payment => ({
          ...payment,
          amount: (prev.total * payment.percentage) / 100
        }))
      }));
    }
  }, [invoiceData.total, invoiceData.paymentSchedule.map(p => p.percentage).join(','), invoiceData.paymentScheduleType]);

  // Auto-populate email data when entering email composer mode
  useEffect(() => {
    if (showEmailComposer) {
      const subject = generateEmailSubject(invoiceData);
      const body = generateEmailBody(invoiceData, formatDate);

      setEmailData(prev => ({
        ...prev,
        to: invoiceData.clientEmail,
        subject,
        body
      }));
    }
  }, [showEmailComposer, invoiceData]);

  // Handle tab changes and sync navigation
  useEffect(() => {
    if (showEmailComposer || showSendOptions) return; // Don't scroll when in email mode

    const scrollToSection = (ref: React.RefObject<HTMLDivElement>) => {
      if (ref.current) {
        ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    switch (activePreviewTab) {
      case 'invoice':
        // Show from Invoice Details to Additional Notes
        scrollToSection(invoiceDetailsRef);
        break;
      case 'payment':
        // Show from Payment Schedule to Additional Notes
        scrollToSection(paymentScheduleRef);
        break;
      case 'email':
        // Focus on email editing functionality
        setShowEmailComposer(true);
        break;
    }
  }, [activePreviewTab, showEmailComposer, showSendOptions]);

  // Initialize email recipient
  useEffect(() => {
    setEmailRecipient(invoiceData.clientEmail);
  }, [invoiceData.clientEmail]);

  // Event handlers
  const handleInputChange = (field: keyof InvoiceData, value: string | number | boolean) => {
    setInvoiceData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    console.log('Saving invoice data:', invoiceData);
    toast.success('Invoice saved successfully!');
  };

  const handleReset = () => {
    setInvoiceData({ ...INITIAL_INVOICE_DATA });
    setResetDialogOpen(false);
    
    setEmailData(INITIAL_EMAIL_DATA);
    setShowEmailComposer(false);
    setShowSendOptions(false);
    setActivePreviewTab('invoice');
    setInputMode('manual');
    setExtractedData(null);
    
    toast.success('Invoice form has been reset to defaults!');
  };

  // File upload and extraction handlers
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsExtracting(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setExtractedData(MOCK_EXTRACTED_DATA);
    setIsExtracting(false);
  };

  const applyExtractedData = (type: 'company' | 'client') => {
    if (!extractedData) return;

    const data = extractedData[type];
    if (type === 'company') {
      setInvoiceData(prev => ({
        ...prev,
        companyName: data.name,
        companyEmail: data.email,
        companyAddress: data.address,
        businessId1Label: data.businessId1Label,
        businessId1Value: data.businessId1Value,
        businessId2Label: data.businessId2Label,
        businessId2Value: data.businessId2Value,
      }));
    } else {
      setInvoiceData(prev => ({
        ...prev,
        clientName: data.name,
        clientEmail: data.email,
        clientAddress: data.address,
      }));
    }
  };

  // Email handlers
  const handleEmailInputChange = (field: keyof EmailData, value: string | boolean) => {
    setEmailData(prev => ({ ...prev, [field]: value }));
  };

  const handleShowSendOptions = () => {
    setShowSendOptions(true);
  };

  const handleSendViaProvider = (provider: 'gmail' | 'outlook' | 'yahoo' | 'default') => {
    const url = createEmailUrl(provider, emailData);
    window.open(url, '_blank');
    
    setShowEmailComposer(false);
    setShowSendOptions(false);
    toast.success(`${provider.charAt(0).toUpperCase() + provider.slice(1)} opened in new tab with your composed email!`);
  };

  const handleBackToInvoice = () => {
    setShowEmailComposer(false);
    setShowSendOptions(false);
    setActivePreviewTab('invoice');
  };

  const handleBackToComposer = () => {
    setShowSendOptions(false);
  };

  // Invoice action handlers
  const handleDownload = () => {
    // Simulate PDF download
    const blob = new Blob(['Mock PDF content'], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${invoiceData.invoiceNumber}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Invoice downloaded successfully!');
  };

  const handleShare = () => {
    setShareDialogOpen(true);
  };

  const handleEmailFromInvoice = () => {
    setActivePreviewTab('email');
  };

  const handleCopyLink = () => {
    const shareableLink = `https://invoice.app/view/${invoiceData.invoiceNumber}`;
    navigator.clipboard.writeText(shareableLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    toast.success('Shareable link copied to clipboard!');
  };

  const handleSocialShare = (platform: string) => {
    const shareText = `Invoice ${invoiceData.invoiceNumber} for ${invoiceData.clientName}`;
    const shareUrl = `https://invoice.app/view/${invoiceData.invoiceNumber}`;
    
    let url = '';
    switch (platform) {
      case 'slack':
        url = `slack://channel?team=&id=&message=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
        break;
      case 'discord':
        // Discord doesn't have direct URL scheme, show copy message
        navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        toast.success('Link copied! Paste it in Discord.');
        return;
      case 'whatsapp':
        url = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
        break;
    }
    
    if (url) {
      window.open(url, '_blank');
    }
    setShareDialogOpen(false);
  };

  // Updated email send handler to redirect to send options
  const handleSendEmail = () => {
    if (!emailRecipient) {
      toast.error('Please enter a recipient email address');
      return;
    }
    
    // Update email data with recipient
    setEmailData(prev => ({ ...prev, to: emailRecipient }));
    
    // Auto-populate email data
    const subject = generateEmailSubject(invoiceData);
    const body = generateEmailBody(invoiceData, formatDate);

    setEmailData(prev => ({
      ...prev,
      to: emailRecipient,
      subject,
      body
    }));

    // Show send options for email client selection
    setShowSendOptions(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/40">
      {/* iOS-style Background Blur Effect */}
      <div className="fixed inset-0 bg-white/80 backdrop-blur-xl -z-10"></div>
      
      <div className="relative z-10 p-4 md:p-6 lg:p-8">
        <div className="max-w-[1600px] mx-auto">
          {/* iOS-style Header */}
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mb-4 shadow-lg">
              <Mail className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">
              {showSendOptions ? 'Send Email' : showEmailComposer ? 'Email Composer' : 'Invoice Generator'}
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto text-base leading-relaxed">
              {showSendOptions 
                ? 'Choose your preferred email client to send the invoice'
                : showEmailComposer 
                  ? 'Compose and edit your invoice email with auto-populated details'
                  : 'Streamline your invoicing—from draft to delivery'
              }
            </p>
          </div>

          {/* iOS-style Preview Toggle Button - Mobile Only */}
          <div className="mb-8 flex justify-center lg:hidden">
            <button 
              onClick={() => setShowPreview(!showPreview)}
              className="inline-flex items-center px-6 py-3 bg-white/80 backdrop-blur-xl border border-gray-200/60 rounded-2xl text-gray-700 font-medium shadow-lg hover:shadow-xl hover:bg-white/90 transition-all duration-300"
            >
              {showPreview ? <EyeOff className="w-5 h-5 mr-2" /> : <Eye className="w-5 h-5 mr-2" />}
              {showPreview ? 'Hide Preview' : 'Show Preview'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* iOS-style Form Section */}
            <div className={`space-y-6 ${showPreview ? 'lg:block' : 'block'}`}>
              {showSendOptions ? (
                <SendOptions
                  emailData={emailData}
                  invoiceData={invoiceData}
                  onEmailInputChange={handleEmailInputChange}
                  onBackToInvoice={handleBackToInvoice}
                  onBackToComposer={handleBackToComposer}
                  onShowSendOptions={handleShowSendOptions}
                  onSendViaGmail={() => handleSendViaProvider('gmail')}
                  onSendViaOutlook={() => handleSendViaProvider('outlook')}
                  onSendViaYahoo={() => handleSendViaProvider('yahoo')}
                  onSendViaDefault={() => handleSendViaProvider('default')}
                />
              ) : showEmailComposer ? (
                <EmailComposer
                  emailData={emailData}
                  invoiceData={invoiceData}
                  onEmailInputChange={handleEmailInputChange}
                  onBackToInvoice={handleBackToInvoice}
                  onBackToComposer={handleBackToComposer}
                  onShowSendOptions={handleShowSendOptions}
                  onSendViaGmail={() => handleSendViaProvider('gmail')}
                  onSendViaOutlook={() => handleSendViaProvider('outlook')}
                  onSendViaYahoo={() => handleSendViaProvider('yahoo')}
                  onSendViaDefault={() => handleSendViaProvider('default')}
                />
              ) : (
                <>
                  <div ref={invoiceDetailsRef}>
                    <InvoiceDetailsSection
                      invoiceData={invoiceData}
                      onInputChange={handleInputChange}
                    />
                  </div>

                  <div ref={businessInfoRef}>
                    <BusinessInformationSection
                      invoiceData={invoiceData}
                      businessInfoTab={businessInfoTab}
                      inputMode={inputMode}
                      isExtracting={isExtracting}
                      extractedData={extractedData}
                      fileInputRef={fileInputRef}
                      onInputChange={handleInputChange}
                      setBusinessInfoTab={setBusinessInfoTab}
                      setInputMode={setInputMode}
                      handleFileUpload={handleFileUpload}
                      applyExtractedData={applyExtractedData}
                    />
                  </div>

                  <div ref={projectFinancialRef}>
                    <ProjectFinancialOverviewSection
                      invoiceData={invoiceData}
                      onInputChange={handleInputChange}
                    />
                  </div>

                  <div ref={paymentScheduleRef}>
                    <PaymentScheduleSection
                      invoiceData={invoiceData}
                      onInputChange={handleInputChange}
                    />
                  </div>

                  <div ref={paymentMethodsRef}>
                    <PaymentMethodsSection
                      invoiceData={invoiceData}
                      onInputChange={handleInputChange}
                    />
                  </div>

                  <div ref={additionalNotesRef}>
                    <AdditionalNotesSection
                      invoiceData={invoiceData}
                      onInputChange={handleInputChange}
                    />
                  </div>

                  {/* iOS-style Action Buttons */}
                  <div className="flex flex-col sm:flex-row justify-center gap-4 pt-8">
                    <button 
                      onClick={handleSave}
                      className="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Save className="w-5 h-5 mr-2" />
                      Save Invoice
                    </button>
                    
                    <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
                      <DialogTrigger asChild>
                        <button 
                          className="inline-flex items-center justify-center px-8 py-4 bg-white/80 backdrop-blur-xl border border-gray-200/60 text-gray-700 font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:bg-white/90 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <RotateCcw className="w-5 h-5 mr-2" />
                          Reset
                        </button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-xl border border-gray-200/60 rounded-3xl shadow-2xl" aria-describedby="reset-dialog-description">
                        <DialogHeader className="space-y-4">
                          <DialogTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                            <div className="flex items-center justify-center w-12 h-12 bg-orange-100 rounded-2xl">
                              <RotateCcw className="w-6 h-6 text-orange-600" />
                            </div>
                            Reset Invoice Form
                          </DialogTitle>
                          <DialogDescription id="reset-dialog-description" className="text-gray-600 leading-relaxed">
                            This will clear all current invoice data and reset the form to default values. This action cannot be undone.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-6 mt-6">
                          <div className="p-4 bg-orange-50/80 rounded-2xl border border-orange-200/60">
                            <p className="text-orange-700 text-sm font-medium">
                              <AlertCircle className="w-4 h-4 inline mr-2" />
                              This will clear all current invoice data and reset the form to default values. This action cannot be undone.
                            </p>
                          </div>
                          
                          <div className="text-sm text-gray-600">
                            <p className="mb-3 font-medium text-gray-900">What will be reset:</p>
                            <ul className="list-disc list-inside space-y-1 text-gray-600">
                              <li>All invoice details and numbers</li>
                              <li>Company and client information</li>
                              <li>Line items and pricing</li>
                              <li>Payment methods and schedules</li>
                              <li>Notes and additional information</li>
                            </ul>
                          </div>

                          <div className="flex gap-3 pt-4">
                            <button 
                              onClick={() => setResetDialogOpen(false)}
                              className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 font-medium rounded-2xl hover:bg-gray-200 transition-colors duration-200"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={handleReset}
                              className="flex-1 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-2xl transition-colors duration-200"
                            >
                              <RotateCcw className="w-4 h-4 mr-2 inline" />
                              Reset Form
                            </button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </>
              )}
            </div>

            {/* iOS-style Preview Section */}
            <div className={`${showPreview ? 'block' : 'hidden'} lg:block`}>
              <div className="sticky top-6">
                <div className="bg-white/80 backdrop-blur-xl border border-gray-200/60 rounded-3xl shadow-2xl overflow-hidden">
                  {/* iOS-style Preview Header */}
                  <div className="p-6 pb-0">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-gray-900 flex items-center gap-3">
                        <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-2xl">
                          <Settings className="w-5 h-5 text-gray-600" />
                        </div>
                        Preview
                      </h2>
                    </div>
                    
                    {/* iOS-style Navigation Tabs */}
                    <div className="flex bg-gray-100/80 rounded-2xl p-1 backdrop-blur-sm">
                      <button
                        onClick={() => setActivePreviewTab('invoice')}
                        className={`flex-1 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                          activePreviewTab === 'invoice'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Invoice PDF
                      </button>
                      <button
                        onClick={() => setActivePreviewTab('payment')}
                        className={`flex-1 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                          activePreviewTab === 'payment'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Payment page
                      </button>
                      <button
                        onClick={() => setActivePreviewTab('email')}
                        className={`flex-1 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                          activePreviewTab === 'email'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Email
                      </button>
                    </div>
                  </div>

                  <div className="p-6">
                    {/* Tab Content */}
                    {activePreviewTab === 'invoice' && (
                      <div className="space-y-6">
                        <InvoicePreviewContent invoiceData={invoiceData} />
                        
                        {/* iOS-style Action Buttons */}
                        <div className="flex justify-center gap-3 pt-6 border-t border-gray-200/60">
                          <button 
                            onClick={handleEmailFromInvoice}
                            className="flex items-center px-6 py-3 bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                          >
                            <Mail className="w-4 h-4 mr-2" />
                            Email
                          </button>
                          <button 
                            onClick={handleDownload}
                            className="flex items-center px-6 py-3 bg-white/80 backdrop-blur-xl border border-gray-200/60 text-gray-700 font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:bg-white/90 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Download
                          </button>
                          <button 
                            onClick={handleShare}
                            className="flex items-center px-6 py-3 bg-white/80 backdrop-blur-xl border border-gray-200/60 text-gray-700 font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:bg-white/90 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
                          >
                            <Share className="w-4 h-4 mr-2" />
                            Share
                          </button>
                        </div>
                      </div>
                    )}
                    {activePreviewTab === 'email' && (
                      <div className="space-y-6">
                        <EmailPreviewContent invoiceData={invoiceData} />
                        
                        {/* iOS-style Send Email Section */}
                        <div className="border-t border-gray-200/60 pt-6">
                          <div className="p-6 bg-blue-50/80 rounded-3xl border border-blue-200/60 space-y-4">
                            <h4 className="text-gray-900 font-bold text-lg">Send Email</h4>
                            <div className="space-y-3">
                              <input
                                type="email"
                                placeholder="client@company.com"
                                value={emailRecipient}
                                onChange={(e) => setEmailRecipient(e.target.value)}
                                className="w-full px-4 py-3 bg-white/80 backdrop-blur-sm border border-blue-200/60 rounded-2xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200"
                              />
                            </div>
                            <button
                              onClick={handleSendEmail}
                              disabled={!emailRecipient}
                              className="w-full flex items-center justify-center px-6 py-4 bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] disabled:transform-none"
                            >
                              <Send className="w-5 h-5 mr-2" />
                              Send Invoice Email
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    {activePreviewTab === 'payment' && <PaymentPageContent invoiceData={invoiceData} />}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* iOS-style Share Dialog */}
        <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
          <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-xl border border-gray-200/60 rounded-3xl shadow-2xl" aria-describedby="share-dialog-description">
            <DialogHeader className="space-y-4">
              <DialogTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-2xl">
                  <Share className="w-6 h-6 text-blue-600" />
                </div>
                Share Invoice
              </DialogTitle>
              <DialogDescription id="share-dialog-description" className="text-gray-600 leading-relaxed">
                Share your invoice with clients or team members using these options.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-8 mt-6">
              {/* Shareable Link */}
              <div className="space-y-4">
                <h4 className="text-gray-900 font-bold">Shareable Link</h4>
                <div className="flex gap-3">
                  <input
                    value={`https://invoice.app/view/${invoiceData.invoiceNumber}`}
                    readOnly
                    className="flex-1 px-4 py-3 bg-gray-50/80 border border-gray-200/60 rounded-2xl text-gray-600 text-sm focus:outline-none"
                  />
                  <button
                    onClick={handleCopyLink}
                    className={`px-4 py-3 font-medium rounded-2xl transition-all duration-200 ${copiedLink ? 'bg-green-100 border border-green-200 text-green-700' : 'bg-white/80 border border-gray-200/60 text-gray-700 hover:bg-white/90'}`}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                {copiedLink && (
                  <p className="text-green-600 text-sm font-medium">Link copied to clipboard!</p>
                )}
              </div>

              {/* Social Share */}
              <div className="space-y-4">
                <h4 className="text-gray-900 font-bold">Share via Apps</h4>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => handleSocialShare('slack')}
                    className="flex flex-col items-center p-4 bg-white/80 border border-gray-200/60 rounded-2xl text-gray-700 hover:bg-purple-50/80 hover:border-purple-200/60 transition-all duration-200"
                  >
                    <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mb-2">
                      <ExternalLink className="w-5 h-5 text-purple-600" />
                    </div>
                    <span className="text-sm font-medium">Slack</span>
                  </button>
                  <button
                    onClick={() => handleSocialShare('discord')}
                    className="flex flex-col items-center p-4 bg-white/80 border border-gray-200/60 rounded-2xl text-gray-700 hover:bg-indigo-50/80 hover:border-indigo-200/60 transition-all duration-200"
                  >
                    <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center mb-2">
                      <ExternalLink className="w-5 h-5 text-indigo-600" />
                    </div>
                    <span className="text-sm font-medium">Discord</span>
                  </button>
                  <button
                    onClick={() => handleSocialShare('whatsapp')}
                    className="flex flex-col items-center p-4 bg-white/80 border border-gray-200/60 rounded-2xl text-gray-700 hover:bg-green-50/80 hover:border-green-200/60 transition-all duration-200"
                  >
                    <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mb-2">
                      <ExternalLink className="w-5 h-5 text-green-600" />
                    </div>
                    <span className="text-sm font-medium">WhatsApp</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <button 
                  onClick={() => setShareDialogOpen(false)}
                  className="px-8 py-3 bg-gray-100 text-gray-700 font-medium rounded-2xl hover:bg-gray-200 transition-colors duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}