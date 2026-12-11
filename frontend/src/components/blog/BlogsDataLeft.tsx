import type React from "react";
import { useEffect, useState, useCallback } from "react";
import BlogModal from "@/components/blog/BlogModal";
import LargeSuccessLoader from "@/components/common/Loader";
import { FiCalendar, FiArrowRight, FiMessageSquare } from "react-icons/fi";
import httpClient from "@/services/httpClient";

interface Comment {
  id: string;
  name: string;
  text: string;
  timestamp: string;
}

interface BlogData {
  id: string;
  image?: string;
  Title?: string;
  Meta_Keys?: string;
  Short_Desc?: string;
  date?: string;
  Admin_ID?: string;
  Description?: string;
  comments?: Comment[];
  [key: string]: unknown;
}

const BlogsDataLeft: React.FC<{ setSelectedBlog?: (blog: BlogData) => void }> = () => {
  const [selectedBlog, setSelectedBlogState] = useState<BlogData | null>(null);
  const [data, setData] = useState<BlogData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await httpClient.get("/blog");
      if (response.data && typeof response.data === "object") {
        const blogsArray = Object.values(response.data) as BlogData[];
        setData(blogsArray);
      } else {
        setData([]);
      }
    } catch (err) {
      console.error("Error fetching blog data:", err);
      setError("Failed to load blog stories. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const handleAddCommentToBlog = (blogId: string, newComment: Comment) => {
    setData((prevData) =>
      prevData.map((blog) => {
        if (blog.id === blogId) {
          const updatedComments = [...(blog.comments || []), newComment];
          if (selectedBlog && selectedBlog.id === blogId) {
            setSelectedBlogState({
              ...selectedBlog,
              comments: updatedComments,
            });
          }
          return { ...blog, comments: updatedComments };
        }
        return blog;
      })
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 w-full md:w-[70%]">
        <LargeSuccessLoader />
      </div>
    );
  }

  return (
    <div className="BlogsContainerLeft w-full md:w-[70%] bg-slate-50/50 p-6 md:p-8 lg:p-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Latest Adventures &amp; Insights</h2>
        <p className="text-gray-500 mt-2">
          Discover stories, guides, and tips shared by our seasoned guides and adventurers.
        </p>
      </div>

      {error ? (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={fetchBlogs}
            className="px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-lg hover:bg-emerald-800"
          >
            Try Again
          </button>
        </div>
      ) : data.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center text-gray-500">
          No blog articles published yet. Check back soon!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((blog) => (
            <div
              key={blog.id}
              className="blog-item bg-white border border-gray-100 shadow-md hover:shadow-xl rounded-2xl overflow-hidden flex flex-col group hover:-translate-y-1 transition-all duration-300 ease-in-out"
            >
              <div className="relative overflow-hidden h-48 bg-gray-100">
                <img
                  src={blog.image || "/placeholder.svg"}
                  alt={blog.Title || "Blog Image"}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/placeholder.svg";
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
              </div>

              <div className="p-5 flex flex-col justify-between flex-grow">
                <div className="mb-4">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-block bg-green-50 text-green-700 font-semibold text-xs px-2.5 py-1 rounded-md uppercase tracking-wider">
                      {blog.Meta_Keys ? blog.Meta_Keys.split(",")[0] : "Explore"}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <FiMessageSquare size={13} />
                      {blog.comments?.length || 0}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-gray-800 line-clamp-2 hover:text-green-700 transition-colors mb-2">
                    {blog.Title || "Untitled Blog"}
                  </h3>
                  <p className="text-gray-600 text-sm line-clamp-3 mb-2">
                    {blog.Short_Desc || "No description available."}
                  </p>
                </div>

                <div className="mt-auto border-t border-gray-50 pt-4 flex items-center justify-between">
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <FiCalendar size={13} />
                    {blog.date || "Recent"}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedBlogState(blog)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:text-green-900 transition-colors group/btn"
                  >
                    Read More
                    <FiArrowRight className="group-hover/btn:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedBlog && (
        <BlogModal
          id={selectedBlog.id}
          image={selectedBlog.image || "/placeholder.svg"}
          title={selectedBlog.Title || "Untitled Blog"}
          author={selectedBlog.Admin_ID || "Adventurer Team"}
          topic={selectedBlog.Meta_Keys ? selectedBlog.Meta_Keys.split(",")[0] : "Explore"}
          description={selectedBlog.Description || "No description available"}
          date={selectedBlog.date || "Recent"}
          comments={selectedBlog.comments}
          onClose={() => setSelectedBlogState(null)}
          onAddComment={handleAddCommentToBlog}
        />
      )}
    </div>
  );
};

export default BlogsDataLeft;
