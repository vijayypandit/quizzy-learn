"use client";

import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  PDFDownloadLink,
} from "@react-pdf/renderer";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface PDFCertificateData {
  recipientName: string;
  quizTitle: string;
  organizationName?: string;
  score: number;
  total: number;
  percentage: number;
  certificateCode: string;
  issuedAt: string;
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    fontFamily: "Helvetica",
  },
  outerBorder: {
    border: "4pt solid #D97706",
    height: "100%",
    padding: 12,
  },
  innerBorder: {
    border: "1.5pt solid #F59E0B",
    height: "100%",
    padding: 24,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  header: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logoText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#2563EB",
    letterSpacing: 1,
  },
  orgText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#0F2A5C",
  },
  body: {
    alignItems: "center",
    textAlign: "center",
    marginVertical: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#0F2A5C",
    letterSpacing: 3,
    marginBottom: 6,
  },
  goldLine: {
    width: 130,
    height: 2,
    backgroundColor: "#F59E0B",
    marginBottom: 14,
  },
  subtext: {
    fontSize: 11,
    color: "#475569",
    marginBottom: 8,
  },
  recipient: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#0F2A5C",
    marginBottom: 10,
    textDecoration: "underline",
  },
  completionText: {
    fontSize: 12,
    color: "#334155",
    lineHeight: 1.5,
    maxWidth: 500,
    textAlign: "center",
  },
  footer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTop: "1pt solid #E2E8F0",
    paddingTop: 12,
  },
  metaLeft: {
    fontSize: 9,
    color: "#64748B",
    marginTop: 2,
  },
  codeHighlight: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#0F2A5C",
  },
  signatureBlock: {
    alignItems: "center",
  },
  signatureLine: {
    width: 140,
    borderBottom: "1pt solid #0F2A5C",
    marginBottom: 4,
  },
  signatureTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#0F2A5C",
  },
});

export function CertificatePDFDoc({ data }: { data: PDFCertificateData }) {
  const formattedDate = new Date(data.issuedAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.outerBorder}>
          <View style={styles.innerBorder}>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.logoText}>Quiz Mania</Text>
                <Text style={{ fontSize: 8, color: "#64748B" }}>
                  Official Certificate of Achievement
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.orgText}>{data.organizationName || "Vijay Classes"}</Text>
                <Text style={{ fontSize: 8, color: "#166534" }}>Certified Partner</Text>
              </View>
            </View>

            {/* Certificate Body */}
            <View style={styles.body}>
              <Text style={styles.title}>CERTIFICATE OF COMPLETION</Text>
              <View style={styles.goldLine} />
              <Text style={styles.subtext}>This certificate is proudly presented to</Text>
              <Text style={styles.recipient}>{data.recipientName}</Text>
              <Text style={styles.completionText}>
                For successfully completing &quot;{data.quizTitle}&quot; with an examination score of{" "}
                {data.percentage}% ({data.score}/{data.total}) on {formattedDate}.
              </Text>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <View>
                <Text style={styles.codeHighlight}>Certificate ID: {data.certificateCode}</Text>
                <Text style={styles.metaLeft}>
                  Verify authenticity at: quizmania.com/verify/{data.certificateCode}
                </Text>
              </View>

              <View style={styles.signatureBlock}>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureTitle}>Authorized Signature</Text>
                <Text style={styles.metaLeft}>Academic Director, {data.organizationName || "Vijay Classes"}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export function CertificateDownloadButton({ data }: { data: PDFCertificateData }) {
  return (
    <PDFDownloadLink
      document={<CertificatePDFDoc data={data} />}
      fileName={`Certificate-${data.certificateCode}.pdf`}
      className="inline-block"
    >
      {({ loading }) => (
        <Button
          variant="primary"
          size="sm"
          disabled={loading}
          className="flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8]"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>{loading ? "Preparing PDF..." : "Download PDF"}</span>
        </Button>
      )}
    </PDFDownloadLink>
  );
}
