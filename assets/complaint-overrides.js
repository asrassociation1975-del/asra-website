/* Verified complaint pages. These replace the NAIC listing when the NAIC link is broken or lands on the wrong page,
   and they survive the monthly NAIC refresh because they are applied in the browser after the data loads.
   url: a page checked by hand that is specifically about filing an insurance complaint.
   none: no specific complaint page was found, so the link goes to the general department page. */
(function () {
  var FIX = {
    AR: { url: 'https://insurance.arkansas.gov/consumer-assistance/consumer-services/file-a-complaint/' },
    CA: { url: 'https://www.insurance.ca.gov/01-consumers/101-help/' },
    DE: { url: 'https://insurance.delaware.gov/services/filecomplaint/' },
    FL: { url: 'https://assistcon.myfloridacfo.gov/en-US/' },
    IL: { url: 'https://idoihelpcenter.illinois.gov/s/' },
    KS: { url: 'https://www.insurance.kansas.gov/consumers/file-a-complaint' },
    KY: { url: 'https://insurance.ky.gov/ppc/forms/complaints_home.aspx' },
    MS: { url: 'https://www.mid.ms.gov/mississippi-insurance-department/consumers/filing-an-online-complaint/' },
    NH: { url: 'https://www.insurance.nh.gov/consumers/filing-complaint' },
    NJ: { url: 'https://www.nj.gov/dobi/consumer.htm' },
    NV: { url: 'https://doi.nv.gov/Consumers/File-A-Complaint/' },
    OK: { url: 'https://www.oid.ok.gov/consumers/file-an-online-complaint/' },
    OR: { url: 'https://dfr.oregon.gov/help/complaints-licenses' },
    PA: { url: 'https://www.pa.gov/agencies/insurance/consumer-help-center/complaints-questions-help' },
    SC: { url: 'https://doi.sc.gov/8/Consumers' },
    VA: { url: 'https://www.scc.virginia.gov/consumers/insurance/file-an-insurance-complaint/' },
    VI: { none: true },
    WI: { url: 'https://oci.wi.gov/complaints' },
    WV: { url: 'https://www.wvinsurance.gov/Consumer_Services' },
    WY: { url: 'https://doi.wyo.gov/consumers/information' }
  };
  window.ASRA_COMPLAINT_FIX = function (list) {
    (list || []).forEach(function (r) {
      var f = FIX[r.code]; if (!f) return;
      if (f.url) { r.complaintUrl = f.url; r.complaintNone = false; }
      else if (f.none) { r.complaintUrl = ''; r.complaintNone = true; }
    });
    return list;
  };
})();
