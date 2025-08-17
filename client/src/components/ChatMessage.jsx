import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

const ChatMessage = ({ sender, message }) => {
  const [expand, setExpand] = useState(false);

  return (
    <>
      {sender === "user" ? (
        <div className="flex justify-end px-4 mt-4">
          <div className="bg-blue-500 text-white p-3 rounded-xl max-w-[75%] text-right">
            {message}
          </div>
        </div>
      ) : (
        <div className="max-w-[85%]">
          <div className="flex flex-col justify-start ml-4 mt-3">
            <div className="bg-black text-white p-2 rounded-xl">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
              >
                {`Response: ${message.response}`}
              </ReactMarkdown>
            </div>
            <div className="max-w-[75%]"></div>
            {(message.final_architecture ||
              message.discussion_focus === "final_design") && (
              <div className="bg-gray-200 text-black p-2 rounded-xl">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeHighlight]}
                >
                  {`Final Architecture Analysis: ${message.final_architecture}`}
                </ReactMarkdown>
              </div>
            )}
            <button
              onClick={() => setExpand((prev) => !prev)}
              className="flex justify-start text-[#63635e]"
            >{`${expand ? "Hide Analysis ⬆️" : "Show Analysis ⬇️"}`}</button>

            {expand && (
              <div className="text-white bg-[#72726c]/10 p-2 rounded-md flex-col">
                {/* 'insights' field */}
                {message.key_insights && (
                  <>
                    <h3 className="font-bold">Key Insights</h3>
                    <ul>
                      {message.key_insights.map((insight, idx) => (
                        <li key={idx}>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeHighlight]}
                          >
                            {insight}
                          </ReactMarkdown>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {/* 'discussion_focus' field */}
                {message.discussion_focus && (
                  <>
                    <h3>
                      <strong>Discussion Focus:</strong>{" "}
                      {message.discussion_focus}
                    </h3>
                  </>
                )}

                {/* 'requirements_understood' field */}
                {message.requirements_understood && (
                  <>
                    <h3 className="font-bold">Requirements Understood</h3>
                    <ul>
                      {Object.entries(message.requirements_understood).map(
                        ([key, value]) => (
                          <li key={key}>
                            <strong>{key}: </strong>
                            {value}
                          </li>
                        )
                      )}
                    </ul>
                  </>
                )}

                {/* 'next_exploration' field */}
                {message.next_exploration && (
                  <>
                    <div>
                      <strong>Next Exploration: </strong>
                      {message.next_exploration}
                    </div>
                    <div>
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeHighlight]}
                      ></ReactMarkdown>
                    </div>
                  </>
                )}
                {message.final_architecture ||
                  (message.discussion_focus === "final_design" && (
                    <div>
                      <p>HElllo</p>
                      <div>{message.final_architecture}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ChatMessage;
