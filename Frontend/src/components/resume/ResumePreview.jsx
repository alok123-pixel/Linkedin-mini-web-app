import ClassicTemplate from "./templates/ClassicTemplate";
import { TEMPLATE_MAP } from "./templates/templateRegistry";

const ResumePreview = ({
  data,
  template,
  templateLayout,
  accentColor,
  classes = "",
}) => {
  const TemplateComponent =
    TEMPLATE_MAP[templateLayout] ||
    TEMPLATE_MAP[template] ||
    ClassicTemplate;

  return (
    <div className="w-full print:bg-white print:p-0">
      {/* Resume Paper */}
      <div
        id="resume-preview"
        className={`mx-auto w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm print:rounded-none print:border-none print:shadow-none ${classes}`}
      >
        <TemplateComponent data={data} accentColor={accentColor} />
      </div>

      {/* Print CSS */}
      <style>
        {`
          @page {
            size: letter;
            margin: 0;
          }

          @media print {
            html, body {
              width: 8.5in;
              height: 11in;
              overflow: hidden;
            }

            body * {
              visibility: hidden;
            }

            #resume-preview, #resume-preview * {
              visibility: visible;
            }

            #resume-preview {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              height: auto;
              margin: 0;
              padding: 0;
              box-shadow: none !important;
              border: none !important;
            }
          }
        `}
      </style>
    </div>
  );
};

export default ResumePreview;
